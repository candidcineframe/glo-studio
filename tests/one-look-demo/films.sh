#!/bin/sh
# Sample films for the test copy, made from the drawn pictures: sh tests/one-look-demo/films.sh FOLDER [4k]
# Each is saved as mp4 (phones, Safari) and webm (test browsers without mp4). Needs ffmpeg. The films are not kept in the repo.
P=$(cd "$(dirname "$0")" && pwd)/pics; mkdir -p "$1"; cd "$1" || exit 1
mk(){ out=$1; s=$2; shift 2; ins=; f=; c=; i=0
 for p in "$@"; do ins="$ins -loop 1 -framerate 25 -t $s -i $P/$p.jpg"; f="$f[$i:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,setsar=1,fade=in:0:8,format=yuv420p[v$i];"; c="$c[v$i]"; i=$((i+1)); done
 ffmpeg -loglevel error -y $ins -f lavfi -t $((s*i)) -i "sine=frequency=196:sample_rate=44100,volume=0.15" -filter_complex "$f${c}concat=n=$i:v=1:a=0[a];[a]drawtext=text='%{pts\:hms}':x=w-tw-30:y=30:fontsize=34:fontcolor=white:box=1:boxcolor=0x46596A@0.8:boxborderw=10[v]" -map "[v]" -map "$i:a" -c:v libx264 -preset fast -crf 30 -g 25 -c:a aac -b:a 64k -movflags +faststart "$out.mp4"
 ffmpeg -loglevel error -y -i "$out.mp4" -vf scale=640:360 -c:v libvpx -deadline realtime -cpu-used 8 -b:v 200k -g 25 -c:a libvorbis "$out.webm"; }
mk bride 15 IMG_2103 IMG_2105 IMG_2106 IMG_2109 & mk groom 12 IMG_2110 IMG_2111 IMG_2112 & mk asir 12 IMG_2104 IMG_2115 IMG_2116 & mk wedding 15 IMG_2101 IMG_2102 IMG_2107 IMG_2108 IMG_2113 IMG_2114 & wait
[ "$2" = 4k ] && ffmpeg -loglevel error -y -i wedding.mp4 -vf scale=3840:2160 -c:v libx264 -preset veryfast -crf 34 -g 50 -c:a copy -movflags +faststart wedding-4k.mp4
exit 0
