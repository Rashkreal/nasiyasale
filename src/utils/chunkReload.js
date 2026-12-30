// Sayt yangilangach, eski ochiq sahifa o'chirilgan JS bo'laklarini so'raydi
// ("Loading chunk N failed"). Bunda sahifani bir marta qayta yuklaymiz.
export function reloadOnChunkError(e) {
  const isChunkError = e?.name === 'ChunkLoadError' || /Loading (CSS )?chunk .+ failed/i.test(e?.message || '');
  if (!isChunkError) return false;
  try {
    // cheksiz qayta yuklanishdan himoya: daqiqada ko'pi bilan bir marta
    const last = Number(sessionStorage.getItem('ns_chunk_reload') || 0);
    if (Date.now() - last < 60000) return false;
    sessionStorage.setItem('ns_chunk_reload', String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
