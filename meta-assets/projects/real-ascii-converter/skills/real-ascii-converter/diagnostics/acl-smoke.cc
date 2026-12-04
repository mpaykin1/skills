#include <acl/core/ansi_allocator.h>
#include <acl/compression/compress.h>
#include <acl/compression/track_error.h>
#include <acl/decompression/decompress.h>
#include <cmath>
#include <iostream>
#include <utility>

int main() {
  acl::ansi_allocator allocator;
  acl::track_array_qvvf tracks(allocator, 1);
  acl::track_desc_transformf description;
  description.output_index = 0;
  description.precision = 0.001f;
  auto track = acl::track_qvvf::make_reserve(description, allocator, 31, 30.0f);
  for (uint32_t i = 0; i < 31; ++i) {
    float t = float(i) / 30.0f;
    track[i] = rtm::qvv_set(rtm::quat_identity(), rtm::vector_set(t, std::sin(t), 0.0f), rtm::vector_set(1.0f));
  }
  tracks[0] = std::move(track);
  auto settings = acl::get_default_compression_settings();
  acl::qvvf_transform_error_metric metric;
  settings.error_metric = &metric;
  acl::compressed_tracks* compressed = nullptr;
  acl::output_stats stats;
  auto status = acl::compress_track_list(allocator, tracks, settings, compressed, stats);
  if (status.any()) { std::cerr << status.c_str(); return 1; }
  acl::decompression_context<acl::default_transform_decompression_settings> context;
  if (!context.initialize(*compressed)) return 2;
  const auto error = acl::calculate_compression_error(allocator, tracks, context, metric);
  std::cout << "ACL compressed bytes: " << compressed->get_size() << ", max sampled error: " << error.error << "\n";
  allocator.deallocate(compressed, compressed->get_size());
  return error.error <= 0.001f ? 0 : 3;
}
