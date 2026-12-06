#!/bin/sh
# 올리기 전에 버전 번호를 새로 찍어 아이패드가 자동으로 새 화면을 받게 함
V=$(date +%Y%m%d%H%M%S)
sed -i.bak "s/var PAGE_VERSION = \"[^\"]*\";/var PAGE_VERSION = \"$V\";/" index.html && rm -f index.html.bak
printf "%s\n" "$V" > version.txt
echo "version $V"
