import React, { useEffect, useState } from "react";
import { Upload, MapPin, ShieldAlert, Anchor, Activity } from "lucide-react";

export default function App() {
  const [file, setFile] = useState(null);
  const [passTime, setPassTime] = useState("2026-03-14T18:30");
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState(null);
  const [pointer, setPointer] = useState({ x: 50, y: 50 });

  useEffect(() => {
    const shell = document.querySelector(".ocean-shell");
    if (!shell) return;

    const handleMove = (event) => {
      const rect = shell.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      setPointer({ x, y });
    };

    const handleLeave = () => setPointer({ x: 50, y: 50 });

    shell.addEventListener("pointermove", handleMove);
    shell.addEventListener("pointerleave", handleLeave);

    return () => {
      shell.removeEventListener("pointermove", handleMove);
      shell.removeEventListener("pointerleave", handleLeave);
    };
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return alert("Please select a .tif file first");

    setIsProcessing(true);
    setResults(null);

    const formData = new FormData();
    formData.append("image", file);
    formData.append("pass_time", passTime);

    try {
      const res = await fetch("http://localhost:5000/api/analyze", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed");
      setResults(data);
    } catch (err) {
      alert(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      className="ocean-shell min-h-screen text-gray-900 font-sans"
      style={{
        "--pointer-x": `${pointer.x}%`,
        "--pointer-y": `${pointer.y}%`,
        "--tilt-x": `${(pointer.y - 50) * 0.18}deg`,
        "--tilt-y": `${(pointer.x - 50) * -0.18}deg`,
      }}
    >
      <div className="bg-scene" aria-hidden="true">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
        <div className="radar-grid" />
        <div className="scan-beam" />
        <div className="ring ring-outer" />
        <div className="ring ring-inner" />
        <div className="float-card">
          <div className="float-card-header">
            <span className="pulse-dot" />
            <span className="pulse-dot pulse-dot-alt" />
          </div>
          <div className="float-card-body">
            <span className="signal-line" />
            <span className="signal-line short" />
            <span className="signal-line tiny" />
          </div>
        </div>
        <div className="water-wave wave-1" />
        <div className="water-wave wave-2" />
        <div className="water-wave wave-3" />
        <div className="particle-field">
          <span className="particle p1" />
          <span className="particle p2" />
          <span className="particle p3" />
          <span className="particle p4" />
          <span className="particle p5" />
          <span className="particle p6" />
          <span className="particle p7" />
          <span className="particle p8" />
          <span className="particle p9" />
          <span className="particle p10" />
        </div>
      </div>

      <div className="app-content relative z-10">
        <header className="bg-slate-950/60 backdrop-blur-sm border-b border-cyan-400/20 shadow-[0_0_30px_rgba(34,211,238,0.12)]">
          <div className="max-w-7xl mx-auto px-6 py-5 flex items-center gap-4">
            <div className="bg-gradient-to-br from-cyan-500/30 to-blue-900/80 p-2.5 rounded-sm border border-cyan-300/30 shadow-[0_0_20px_rgba(34,211,238,0.35)]">
              <ShieldAlert className="text-cyan-100" size={24} />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-black tracking-[0.14em] text-cyan-50 uppercase leading-tight">
                Marine Intelligence Terminal
              </h1>
              <p className="mt-1 text-[10px] md:text-xs font-semibold text-cyan-200/80 uppercase tracking-[0.28em]">
                SAR Attribution & Traffic Module
              </p>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-6 py-8 md:py-10">
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4">
              <div className="bg-slate-950/60 border border-cyan-400/20 shadow-[0_0_25px_rgba(34,211,238,0.12)] backdrop-blur-md overflow-hidden rounded-sm">
                <div className="bg-slate-900/75 px-5 py-3 border-b border-cyan-400/20">
                  <h2 className="text-sm font-bold text-cyan-100 uppercase tracking-[0.18em] flex items-center gap-2">
                    <Activity size={16} /> Data Ingestion
                  </h2>
                </div>

                <div className="p-5">
                  <form onSubmit={handleUpload} className="space-y-5">
                    <div>
                      <label className="block text-[11px] font-bold text-cyan-100 uppercase mb-2 tracking-[0.16em]">
                        1. Sentinel-1 SAR Telemetry (.tif)
                      </label>
                      <input
                        type="file"
                        accept=".tif,.tiff"
                        onChange={(e) => setFile(e.target.files[0])}
                        className="block w-full text-sm text-cyan-100/80 border border-cyan-400/20 rounded-sm cursor-pointer file:mr-4 file:py-2 file:px-4 file:border-0 file:bg-slate-800 file:text-cyan-100 file:font-semibold hover:file:bg-slate-700 transition-colors bg-slate-900/40"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-cyan-100 uppercase mb-2 tracking-[0.16em]">
                        2. UTC Timestamp Boundary
                      </label>
                      <input
                        type="datetime-local"
                        value={passTime}
                        onChange={(e) => setPassTime(e.target.value)}
                        className="block w-full border border-cyan-400/20 rounded-sm shadow-sm py-2 px-3 text-sm text-cyan-50 bg-slate-900/40 focus:outline-none focus:ring-1 focus:ring-cyan-400 focus:border-cyan-400"
                      />
                    </div>

                    <hr className="border-cyan-400/20" />

                    <button
                      type="submit"
                      disabled={isProcessing}
                      className="w-full bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-black py-3 px-4 rounded-sm text-[11px] uppercase tracking-[0.22em] transition-all disabled:opacity-50 disabled:cursor-not-allowed border border-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.4)]"
                    >
                      {isProcessing ? "Executing Analysis..." : "Initialize Routine"}
                    </button>
                  </form>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8">
              {isProcessing && (
                <div className="bg-slate-950/60 border border-cyan-400/20 shadow-[0_0_25px_rgba(34,211,238,0.12)] h-full min-h-[400px] flex flex-col items-center justify-center backdrop-blur-sm rounded-sm">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400 mb-4"></div>
                  <p className="text-sm font-semibold text-cyan-100 uppercase tracking-[0.28em]">
                    Computing Intersections...
                  </p>
                </div>
              )}

              {results && !isProcessing && (
                <div className="space-y-6">
                  {results.suspects && results.suspects.length === 0 ? (
                    <div className="bg-yellow-500/10 rounded-sm border-l-4 border-yellow-500 p-6 shadow-[0_0_25px_rgba(250,204,21,0.12)] backdrop-blur-sm">
                      <h3 className="text-yellow-200 font-bold uppercase tracking-widest mb-2">
                        Notice: No Traffic Found
                      </h3>
                      <p className="text-yellow-100 text-sm">
                        An oil spill centroid was detected at Latitude{" "}
                        {results.spill?.lat?.toFixed(4)}, Longitude{" "}
                        {results.spill?.lon?.toFixed(4)}. However, no tanker
                        traffic was found in the AIS logs within the specified
                        time boundary.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="bg-slate-950/70 rounded-sm border-l-4 border-l-red-600 border-y border-r border-cyan-400/20 shadow-[0_0_25px_rgba(34,211,238,0.12)] overflow-hidden backdrop-blur-sm">
                        <div className="bg-red-600/10 px-6 py-5 border-b border-red-400/20 flex justify-between items-start">
                          <div>
                            <span className="inline-block px-2 py-1 bg-red-600 text-white text-[10px] font-bold uppercase tracking-[0.2em] rounded-sm mb-2">
                              Primary Target
                            </span>
                            <h3 className="text-2xl md:text-3xl font-black text-cyan-50 tracking-tight">
                              {results.suspects[0]?.name || "UNKNOWN VESSEL"}
                            </h3>
                            <p className="text-sm text-cyan-200 font-mono mt-2">
                              MMSI: {results.suspects[0]?.mmsi || "N/A"}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] font-bold text-cyan-200 uppercase tracking-[0.16em]">
                              Detected Origin
                            </p>
                            <p className="font-mono text-cyan-50 flex items-center gap-1 justify-end mt-2 font-semibold bg-slate-900/70 px-2 py-1 border border-cyan-400/20 rounded-sm">
                              <MapPin size={14} className="text-red-400" />
                              {results.spill?.lat?.toFixed(4) || "0.0000"},{" "}
                              {results.spill?.lon?.toFixed(4) || "0.0000"}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 divide-x divide-cyan-400/10 bg-slate-950/30">
                          <div className="p-4">
                            <p className="text-[10px] font-bold text-cyan-200 uppercase tracking-[0.16em]">
                              Proximity (NM)
                            </p>
                            <p className="text-lg font-mono font-bold text-cyan-50 mt-1">
                              {results.suspects[0]?.dist || "0.0"}
                            </p>
                          </div>
                          <div className="p-4 bg-red-500/5">
                            <p className="text-[10px] font-bold text-cyan-200 uppercase tracking-[0.16em]">
                              Speed Over Ground
                            </p>
                            <p
                              className={`text-lg font-mono font-bold mt-1 ${
                                results.suspects[0]?.speed < 4
                                  ? "text-red-400"
                                  : "text-cyan-50"
                              }`}
                            >
                              {results.suspects[0]?.speed || "0.0"}{" "}
                              <span className="text-sm font-sans text-cyan-200 font-normal">
                                kts
                              </span>
                            </p>
                          </div>
                          <div className="p-4">
                            <p className="text-[10px] font-bold text-cyan-200 uppercase tracking-[0.16em]">
                              Log Timestamp
                            </p>
                            <p className="text-lg font-mono font-bold text-cyan-50 mt-1">
                              {results.suspects[0]?.time?.split(" ")[1] ||
                                results.suspects[0]?.time ||
                                "N/A"}
                            </p>
                          </div>
                        </div>
                      </div>

                      {results.suspects.length > 1 && (
                        <div className="bg-slate-950/60 rounded-sm border border-cyan-400/20 shadow-[0_0_25px_rgba(34,211,238,0.12)] overflow-hidden backdrop-blur-sm">
                          <div className="bg-slate-900/75 px-5 py-3 border-b border-cyan-400/20">
                            <h3 className="text-sm font-bold text-cyan-100 uppercase tracking-[0.18em] flex items-center gap-2">
                              <Anchor size={16} /> Regional Traffic Correlates
                            </h3>
                          </div>

                          <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-cyan-400/10">
                              <thead className="bg-slate-900/60">
                                <tr>
                                  <th className="px-6 py-3 text-left text-[10px] font-bold text-cyan-200 uppercase tracking-[0.16em]">
                                    Vessel Name
                                  </th>
                                  <th className="px-6 py-3 text-left text-[10px] font-bold text-cyan-200 uppercase tracking-[0.16em]">
                                    MMSI
                                  </th>
                                  <th className="px-6 py-3 text-right text-[10px] font-bold text-cyan-200 uppercase tracking-[0.16em]">
                                    Distance
                                  </th>
                                  <th className="px-6 py-3 text-right text-[10px] font-bold text-cyan-200 uppercase tracking-[0.16em]">
                                    Speed
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="bg-slate-950/20 divide-y divide-cyan-400/10">
                                {results.suspects.slice(1).map((ship, idx) => (
                                  <tr
                                    key={idx}
                                    className="hover:bg-slate-900/40 transition-colors"
                                  >
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-cyan-50">
                                      {ship.name}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-cyan-200">
                                      {ship.mmsi}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-cyan-50 text-right">
                                      {ship.dist}{" "}
                                      <span className="text-cyan-300 font-sans text-xs">
                                        NM
                                      </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-right">
                                      <span
                                        className={`px-2 py-1 rounded-sm ${
                                          ship.speed < 4
                                            ? "bg-red-500/15 text-red-300 font-bold"
                                            : "bg-slate-800 text-cyan-100"
                                        }`}
                                      >
                                        {ship.speed}{" "}
                                        <span className="font-sans text-xs opacity-75">
                                          kts
                                        </span>
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}