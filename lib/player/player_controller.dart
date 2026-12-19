import 'package:flutter/foundation.dart';
import 'package:just_audio/just_audio.dart';
import '../data/audius_api.dart';
import '../data/models.dart';

class PlayerController extends ChangeNotifier {
  final AudioPlayer player = AudioPlayer();
  final _api = AudiusApi();
  final Map<String, AudioSource> _sources = {};
  List<Track> queue = [];
  int index = 0;
  bool playing = false;
  String? error;

  Track? get current => queue.isEmpty ? null : queue[index];

  PlayerController() {
    player.playingStream.listen((p) {
      playing = p;
      notifyListeners();
    });
    player.currentIndexStream.listen((i) {
      if (i == null || i >= queue.length) return;
      index = i;
      notifyListeners();
      // Fast start: warm the first bytes of the next two tracks.
      _warm(i + 1);
      _warm(i + 2);
    });
    player.playbackEventStream.listen((_) {}, onError: (Object e, StackTrace st) {
      error = 'Ошибка воспроизведения';
      notifyListeners();
    });
  }

  /// LockCachingAudioSource saves the stream to disk while playing, so a
  /// replay is instant and works offline. Not available on web.
  AudioSource _source(Track t) => _sources.putIfAbsent(t.id, () {
        final uri = Uri.parse(_api.streamUrl(t.id));
        return kIsWeb ? AudioSource.uri(uri) : LockCachingAudioSource(uri);
      });

  Future<void> _warm(int i) async {
    if (i < 0 || i >= queue.length) return;
    final s = _source(queue[i]);
    if (s is! LockCachingAudioSource) return;
    try {
      final r = await s.request(0, 256 * 1024);
      await r.stream.drain();
    } catch (_) {}
  }

  Future<void> playQueue(List<Track> tracks, int start) async {
    queue = tracks;
    index = start;
    error = null;
    notifyListeners();
    try {
      await player.setAudioSource(
        ConcatenatingAudioSource(useLazyPreparation: true, children: tracks.map(_source).toList()),
        initialIndex: start,
      );
      player.play();
    } catch (_) {
      error = 'Не удалось загрузить трек';
      notifyListeners();
    }
  }

  void toggle() => playing ? player.pause() : player.play();
  void next() => player.seekToNext();
  void previous() => player.position.inSeconds > 3 ? player.seek(Duration.zero) : player.seekToPrevious();

  @override
  void dispose() {
    player.dispose();
    super.dispose();
  }
}
