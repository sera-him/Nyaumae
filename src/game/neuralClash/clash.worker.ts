import { computeClashFrames, type ClashRequest } from './timeline';

self.onmessage = ({ data }: MessageEvent<ClashRequest>) => {
  self.postMessage(computeClashFrames(data));
};
