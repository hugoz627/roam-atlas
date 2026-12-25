#!/usr/bin/env bash
# 按机位方向生成透视缩略图，保持横纵视野与 8:5 宽高比一致。
set -eu
mkdir -p public/thumbs
thumbnail() {
  local name="$1" yaw="$2" pitch="$3" horizontal="$4" vertical
  vertical=$(node -p "Math.atan(Math.tan($horizontal * Math.PI / 360) / 1.6) * 360 / Math.PI")
  ffmpeg -loglevel error -i "public/scenes/$name.webp" \
    -vf "v360=e:flat:yaw=$yaw:pitch=$pitch:h_fov=$horizontal:v_fov=$vertical:w=640:h=400:interp=lanczos" \
    -frames:v 1 -q:v 84 -y "public/thumbs/$name.webp"
}
thumbnail eiffel -96 10 72
thumbnail lake 1 -3 95
thumbnail alps 24 8 100
thumbnail park -2 4 100
thumbnail neptune -173 4 68
thumbnail beach 41 -3 95
thumbnail pat 0 19 102
thumbnail rhodes -59 11 102
thumbnail london 67 6 72
