// Large media (archive covers and videos, the showreel) lives in the R2 bucket
// and is served by the Worker at /media/<key> (see worker/index.ts), with the
// same keys as the old site folders: archive/<project>/<file>.
export const media = (path: string) => `/media/${path.replace(/^\/+/, "")}`;
