import argparse
from pathlib import Path

import numpy as np
import rasterio
import segmentation_models_pytorch as smp
import torch


def load_unet_model(weights_path, device):
    model = smp.Unet(
        encoder_name="resnet34",
        encoder_weights=None,
        in_channels=1,
        classes=1,
    )
    checkpoint = torch.load(weights_path, map_location=device)
    if isinstance(checkpoint, dict) and "state_dict" in checkpoint:
        checkpoint = checkpoint["state_dict"]
    model.load_state_dict(checkpoint)
    model.to(device)
    model.eval()
    return model


def _tile_starts(length, tile_size, stride):
    if length <= tile_size:
        return [0]
    starts = list(range(0, length - tile_size + 1, stride))
    final_start = length - tile_size
    if starts[-1] != final_start:
        starts.append(final_start)
    return starts


def predict_full_scene(image, valid_pixels, model, device, tile_size=512, overlap=64):
    if tile_size < 1 or overlap < 0 or overlap >= tile_size:
        raise ValueError("tile_size must be positive and overlap must be smaller than tile_size")

    valid_values = image[valid_pixels]
    if valid_values.size == 0:
        raise ValueError("The input raster contains no valid pixels")

    low = float(valid_values.min())
    high = float(valid_values.max())
    normalized = np.zeros(image.shape, dtype=np.float32)
    if high > low:
        normalized[valid_pixels] = (image[valid_pixels] - low) / (high - low)

    height, width = image.shape
    stride = tile_size - overlap
    probability_sum = np.zeros((height, width), dtype=np.float32)
    probability_count = np.zeros((height, width), dtype=np.float32)

    with torch.inference_mode():
        for top in _tile_starts(height, tile_size, stride):
            for left in _tile_starts(width, tile_size, stride):
                bottom = min(top + tile_size, height)
                right = min(left + tile_size, width)
                tile = normalized[top:bottom, left:right]
                pad_height = tile_size - tile.shape[0]
                pad_width = tile_size - tile.shape[1]
                pad_mode = "reflect" if min(tile.shape) > 1 else "edge"
                tile = np.pad(tile, ((0, pad_height), (0, pad_width)), mode=pad_mode)

                tensor = torch.from_numpy(np.ascontiguousarray(tile)).unsqueeze(0).unsqueeze(0).to(device)
                logits = model(tensor)
                probabilities = torch.sigmoid(logits).squeeze(0).squeeze(0).cpu().numpy()
                probabilities = probabilities[: bottom - top, : right - left]

                probability_sum[top:bottom, left:right] += probabilities
                probability_count[top:bottom, left:right] += 1

    probabilities = probability_sum / np.maximum(probability_count, 1)
    probabilities[~valid_pixels] = 0
    return probabilities


def _write_geotiff(output_path, array, source_profile, dtype):
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    profile = source_profile.copy()
    profile.update(
        driver="GTiff",
        count=1,
        dtype=dtype,
        compress="deflate",
        nodata=None,
    )
    with rasterio.open(output_path, "w", **profile) as destination:
        destination.write(array.astype(dtype, copy=False), 1)


def segment_geotiff(
    image_path,
    weights_path,
    probability_path,
    mask_path,
    threshold=0.5,
    tile_size=512,
    overlap=64,
):
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model = load_unet_model(weights_path, device)

    with rasterio.open(image_path) as source:
        raster = source.read(1, masked=True)
        valid_pixels = ~np.ma.getmaskarray(raster)
        image = np.asarray(raster.filled(0), dtype=np.float32)

        probabilities = predict_full_scene(
            image,
            valid_pixels,
            model,
            device,
            tile_size=tile_size,
            overlap=overlap,
        )
        mask = (probabilities >= threshold).astype(np.uint8)
        transform = source.transform
        crs = source.crs
        profile = source.profile.copy()

    _write_geotiff(probability_path, probabilities, profile, "float32")
    _write_geotiff(mask_path, mask, profile, "uint8")

    spill_rows, spill_cols = np.where(mask == 1)
    if spill_rows.size == 0:
        centroid = None
    else:
        row = float(spill_rows.mean())
        col = float(spill_cols.mean())
        x, y = rasterio.transform.xy(transform, row, col)
        centroid = {"x": x, "y": y, "crs": str(crs) if crs else None}

    return centroid


def main():
    parser = argparse.ArgumentParser(description="Create georeferenced oil-spill segmentation maps.")
    parser.add_argument("image", help="Input single-band SAR GeoTIFF")
    parser.add_argument("--weights", default="unet_oil_spill.pth", help="Compatible trained U-Net weights")
    parser.add_argument("--probability", default="spill_probability.tif", help="Output probability GeoTIFF")
    parser.add_argument("--mask", default="spill_mask.tif", help="Output binary mask GeoTIFF")
    parser.add_argument("--threshold", type=float, default=0.5, help="Probability threshold from 0 to 1")
    parser.add_argument("--tile-size", type=int, default=512, help="Inference tile size in pixels")
    parser.add_argument("--overlap", type=int, default=64, help="Overlap between inference tiles in pixels")
    args = parser.parse_args()

    if not 0 <= args.threshold <= 1:
        parser.error("--threshold must be between 0 and 1")

    centroid = segment_geotiff(
        args.image,
        args.weights,
        args.probability,
        args.mask,
        threshold=args.threshold,
        tile_size=args.tile_size,
        overlap=args.overlap,
    )
    print(f"Probability map: {args.probability}")
    print(f"Binary spill mask: {args.mask}")
    if centroid is None:
        print("No spill pixels detected at the selected threshold.")
    else:
        print(
            "Mask centroid in raster coordinates: "
            f"x={centroid['x']}, y={centroid['y']} (CRS: {centroid['crs']})"
        )


if __name__ == "__main__":
    main()