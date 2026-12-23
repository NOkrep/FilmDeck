import { PuhuTvAdapter } from './puhu.js';
import { KickAdapter } from './kick.js';
import { NowTvAdapter, TrtAdapter } from './now-trt.js';
import { HlsJsAdapter, YouTubeAdapter } from './hls-youtube.js';
import { VideoJsAdapter } from './videojs.js';
import { DashJsAdapter, GenericAdapter, ShakaPlayerAdapter } from './shaka-dash-generic.js';

PuhuTvAdapter.tier = 1; PuhuTvAdapter.displayName = 'PuhuTV (Tier 1)';
KickAdapter.tier = 1; KickAdapter.displayName = 'Kick.com (Tier 1)';
NowTvAdapter.tier = 1; NowTvAdapter.displayName = 'Now TV / Fox (Tier 1)';
TrtAdapter.tier = 1; TrtAdapter.displayName = 'TRT 1 / TRT İzle (Tier 1)';
HlsJsAdapter.tier = 2; HlsJsAdapter.displayName = 'Hls.js Kütüphanesi (Tier 2)';

export const ALL_ADAPTERS = [
  KickAdapter,
  TrtAdapter,
  NowTvAdapter,
  PuhuTvAdapter,
  YouTubeAdapter,
  VideoJsAdapter,
  HlsJsAdapter,
  ShakaPlayerAdapter,
  DashJsAdapter,
  GenericAdapter
];
