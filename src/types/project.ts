export interface ProjectMetadata {
  id: string;
  name: string;
  aspectRatio: '16:9' | '9:16' | '1:1';
  fps: 24 | 30 | 60;
  resolution: '1920x1080' | '1280x720' | '1080x1920';
}
