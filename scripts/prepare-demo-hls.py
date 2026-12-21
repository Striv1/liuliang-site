#!/usr/bin/env python3
"""Package the demo for adaptive playback. Requires ffmpeg and ffprobe.

Usage: python3 scripts/prepare-demo-hls.py assets/videos/ahs-hls-YYYYMMDD [source.mp4]
source defaults to the full recording; pass the highlight cut to package it the same way.
The source must have a keyframe every 2 s (-g 60 at 30 fps), because the original tier is remuxed.
Use a new output directory for each revision: published segments are immutable.
The original-quality rendition is remuxed without re-encoding.
"""
import json
import math
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent.parent
SOURCE = (ROOT / sys.argv[2]).resolve() if len(sys.argv) > 2 else ROOT / "assets/videos/ahs-feishu-demo.mp4"


def run(*args):
    subprocess.run(args, check=True)


def probe(path):
    return json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_data",
        "-show_entries", "stream=width,height,extradata", "-of", "json", str(path),
    ]))["streams"][0]


def package(video, destination):
    destination.mkdir()
    # Use the same original audio in every rendition to keep switching seamless.
    run("ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(video),
        "-i", str(SOURCE), "-map", "0:v:0", "-map", "1:a:0", "-c", "copy",
        "-f", "hls", "-hls_time", "4", "-hls_playlist_type", "vod",
        "-hls_flags", "independent_segments", "-hls_segment_filename",
        str(destination / "segment-%03d.ts"), str(destination / "index.m3u8"))
    lines = (destination / "index.m3u8").read_text().splitlines()
    durations = [float(line.split(":")[1].rstrip(","))
                 for line in lines if line.startswith("#EXTINF:")]
    sizes = [(destination / line).stat().st_size for line in lines
             if line and not line.startswith("#")]
    info = probe(video)
    # AVCDecoderConfigurationRecord: version, profile, compatibility, level.
    hex_data = info["extradata"].splitlines()[1].split(":", 1)[1].split("  ")[0]
    codec = "avc1." + bytes.fromhex(hex_data.strip())[1:4].hex()
    # RFC 8216 peak bandwidth excludes segments shorter than half TARGETDURATION.
    peak = max(s * 8 / d for s, d in zip(sizes, durations) if d >= 2)
    return (f'#EXT-X-STREAM-INF:BANDWIDTH={math.ceil(peak)},'
            f'AVERAGE-BANDWIDTH={math.ceil(sum(sizes) * 8 / sum(durations))},'
            f'RESOLUTION={info["width"]}x{info["height"]},FRAME-RATE=30.000,'
            f'CODECS="{codec},mp4a.40.2"\n{destination.name}/index.m3u8\n')


def main():
    output = (ROOT / sys.argv[1]).resolve()
    if output.exists():
        raise SystemExit("Use a new output directory; never overwrite published segments.")
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="ahs-hls-") as temporary:
        temporary = Path(temporary)
        clear = temporary / "clear.mp4"
        run("ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(SOURCE),
            "-map", "0:v:0", "-an", "-vf", "scale=1600:1006:flags=lanczos,setsar=1",
            "-c:v", "libx264", "-preset", "fast", "-crf", "20", "-maxrate", "1800k",
            "-bufsize", "3600k", "-profile:v", "main", "-level:v", "4.0",
            "-pix_fmt", "yuv420p", "-bf", "0", "-g", "60", "-keyint_min", "60",
            "-sc_threshold", "0", "-force_key_frames", "expr:gte(t,n_forced*2)",
            "-movflags", "+faststart", str(clear))
        low = temporary / "mobile.mp4"
        run("ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(SOURCE),
            "-map", "0:v:0", "-an", "-vf", "scale=960:604:flags=lanczos,setsar=1",
            "-c:v", "libx264", "-preset", "fast", "-crf", "22", "-maxrate", "650k",
            "-bufsize", "1300k", "-profile:v", "main", "-level:v", "3.1",
            "-pix_fmt", "yuv420p", "-bf", "0", "-g", "60", "-keyint_min", "60",
            "-sc_threshold", "0", "-force_key_frames", "expr:gte(t,n_forced*2)",
            "-movflags", "+faststart", str(low))
        output.mkdir()
        # iOS starts from the first entry. The server only has ~3 Mbps of egress, so list the
        # 960 tier first for a sub-second start; adaptive bitrate climbs from there.
        tiers = {name: package(source, output / name) for name, source in [("original", SOURCE), ("clear", clear), ("mobile", low)]}
        master = "#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-INDEPENDENT-SEGMENTS\n"
        master += tiers["mobile"] + tiers["clear"] + tiers["original"]
        (output / "master.m3u8").write_text(master)
        print(master)


if __name__ == "__main__":
    main()
