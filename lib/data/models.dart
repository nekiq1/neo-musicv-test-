class Track {
  final String id, title, artist;
  final String? art150, art480;
  final int duration;

  const Track({
    required this.id,
    required this.title,
    required this.artist,
    this.art150,
    this.art480,
    this.duration = 0,
  });

  /// Parse an Audius API track object.
  factory Track.fromApi(Map<String, dynamic> j) {
    final art = (j['artwork'] as Map?)?.cast<String, dynamic>();
    return Track(
      id: j['id'] as String,
      title: (j['title'] as String?) ?? '',
      artist: ((j['user'] as Map?)?['name'] as String?) ?? '',
      art150: art?['150x150'] as String?,
      art480: art?['480x480'] as String?,
      duration: (j['duration'] as num?)?.toInt() ?? 0,
    );
  }

  factory Track.fromMap(Map<String, dynamic> m) => Track(
        id: m['id'] as String,
        title: m['title'] as String,
        artist: m['artist'] as String,
        art150: m['a150'] as String?,
        art480: m['a480'] as String?,
        duration: (m['d'] as num?)?.toInt() ?? 0,
      );

  Map<String, dynamic> toMap() =>
      {'id': id, 'title': title, 'artist': artist, 'a150': art150, 'a480': art480, 'd': duration};
}
