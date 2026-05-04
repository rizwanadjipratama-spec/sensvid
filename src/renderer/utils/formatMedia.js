function secondsToClock(totalSeconds) {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '--';

  const seconds = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
  const minutes = Math.floor((totalSeconds / 60) % 60).toString().padStart(2, '0');
  const hours = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');

  if (hours === '00') return `${minutes}:${seconds}`;
  return `${hours}:${minutes}:${seconds}`;
}

function normalizeFrameRate(rawFrameRate) {
  if (!rawFrameRate || rawFrameRate === '0/0') return '--';
  if (!String(rawFrameRate).includes('/')) return String(rawFrameRate);

  const [num, den] = rawFrameRate.split('/').map(Number);
  if (!num || !den) return '--';
  return (num / den).toFixed(2);
}

function getVideoStream(metadata) {
  return metadata?.streams?.find((stream) => stream.codec_type === 'video') || null;
}

function getAudioStream(metadata) {
  return metadata?.streams?.find((stream) => stream.codec_type === 'audio') || null;
}

module.exports = {
  secondsToClock,
  normalizeFrameRate,
  getVideoStream,
  getAudioStream,
};
