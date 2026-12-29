export function released(
  items: {
    id: string;
    episode_no: number;
    releaseDate: string;
    time: string;
    title: string;
  }[],
  since: Map<number, Date>,
  now: number
) {
  return items.flatMap((item) => {
    const animeId = Number(item.id),
      start = since.get(animeId),
      airedAt = new Date(item.releaseDate + 'T' + item.time + 'Z');
    return start &&
      item.episode_no > 0 &&
      airedAt > start &&
      airedAt.getTime() <= now
      ? [{ animeId, episode: item.episode_no, title: item.title, airedAt }]
      : [];
  });
}
