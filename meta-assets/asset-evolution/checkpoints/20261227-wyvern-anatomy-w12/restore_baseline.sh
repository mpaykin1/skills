#!/bin/sh
set -eu
# Use exact Library reserve if available; otherwise recover original owner W6 archive and
# checkpoint copies w7,w8,w9,w10,w11 from the recorded branch and run these commands.
# Upstream data must have the previously recorded SHA-256 and license.
cd ../w7
node resample_tracks.mjs quant16 .0001 16
node morph_normal_pack.mjs 14
cd ../w8
node simplify_family.mjs .85 .0005 lod85 Ironback,Needlewing,Crownback,Reedclaw
node quantize_geometry.mjs quant85 Ironback,Needlewing,Crownback,Reedclaw
python prepare_proc_models.py quant85 final-proc
cd ../w9;node strip_horn.mjs
cd ../w10;node strip_scute.mjs
cd ../w11;node strip_hide.mjs
# compare exact packed SHA from W11 checkpoint before proceeding (recovery-proof.json)
node hydrate_node.mjs
