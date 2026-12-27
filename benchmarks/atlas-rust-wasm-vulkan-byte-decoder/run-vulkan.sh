#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
R="$(realpath vulkan-debs/isolated)"
export LD_LIBRARY_PATH="$R/usr/lib/x86_64-linux-gnu"
export VK_DRIVER_FILES="$R/usr/share/vulkan/icd.d/lvp_icd.json" VK_ICD_FILENAMES="$R/usr/share/vulkan/icd.d/lvp_icd.json"
export VK_LAYER_PATH="$R/usr/share/vulkan/explicit_layer.d"
unset VK_ADD_DRIVER_FILES VK_LOADER_DRIVERS_SELECT VK_LOADER_DRIVERS_DISABLE VK_INSTANCE_LAYERS VK_ADD_LAYER_PATH VK_LOADER_LAYERS_ENABLE VK_LOADER_LAYERS_DISABLE
"$R/usr/bin/glslangValidator" -V --target-env vulkan1.1 src/rle.comp -o results/rle.spv
"$R/usr/bin/spirv-val" --target-env vulkan1.1 results/rle.spv
gcc -std=c11 -D_POSIX_C_SOURCE=200809L -O2 -Wall -Wextra -I"$R/usr/include" src/vulkan_rle.c -l:libvulkan.so.1 -o results/vulkan-rle
for id in real-alpha-bestlocal rle rle-tail; do
 results/vulkan-rle results/rle.spv fixtures/"$id".pkt fixtures/"$id".raw results/"$id".vulkan.decoded > results/"$id".vulkan.json 2>results/"$id".vulkan.log
 cmp fixtures/"$id".raw results/"$id".vulkan.decoded
 cmp results/"$id".decoded results/"$id".vulkan.decoded
 cat results/"$id".vulkan.json
 test ! -s results/"$id".vulkan.log
done
results/vulkan-rle --negative > results/vulkan-negative.stdout 2>results/vulkan-negative.log
grep -F 'VUID-VkBufferCreateInfo-size-00912' results/vulkan-negative.log
cat results/vulkan-negative.stdout
