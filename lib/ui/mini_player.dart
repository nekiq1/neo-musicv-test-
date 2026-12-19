import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../player/player_controller.dart';
import 'now_playing.dart';
import 'widgets.dart';

void openNowPlaying(BuildContext context) {
  Navigator.of(context).push(PageRouteBuilder(
    transitionDuration: const Duration(milliseconds: 450),
    reverseTransitionDuration: const Duration(milliseconds: 350),
    pageBuilder: (_, __, ___) => const NowPlaying(),
    transitionsBuilder: (_, a, __, child) => SlideTransition(
      position: Tween(begin: const Offset(0, 1), end: Offset.zero)
          .animate(CurvedAnimation(parent: a, curve: Curves.easeOutCubic, reverseCurve: Curves.easeInCubic)),
      child: child,
    ),
  ));
}

class MiniPlayer extends StatelessWidget {
  const MiniPlayer({super.key});

  @override
  Widget build(BuildContext context) {
    final hasTrack = context.select<PlayerController, bool>((p) => p.current != null);
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 380),
      switchInCurve: Curves.easeOutCubic,
      transitionBuilder: (c, a) => SlideTransition(
        position: Tween(begin: const Offset(0, 1.2), end: Offset.zero).animate(a),
        child: FadeTransition(opacity: a, child: c),
      ),
      child: hasTrack ? const _Bar(key: ValueKey('bar')) : const SizedBox.shrink(key: ValueKey('none')),
    );
  }
}

class _Bar extends StatelessWidget {
  const _Bar({super.key});

  @override
  Widget build(BuildContext context) {
    final p = context.watch<PlayerController>();
    final t = p.current!;
    return GestureDetector(
      onTap: () => openNowPlaying(context),
      child: Glass(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(10, 8, 6, 6),
            child: Row(children: [
              Hero(tag: 'np-art', child: Art(url: t.art150, size: 46, radius: 10)),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(t.title, maxLines: 1, overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontWeight: FontWeight.w700)),
                  Text(t.artist, maxLines: 1, overflow: TextOverflow.ellipsis,
                      style: const TextStyle(color: Colors.white60, fontSize: 12.5)),
                ]),
              ),
              IconButton(
                onPressed: p.toggle,
                icon: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 200),
                  transitionBuilder: (c, a) => ScaleTransition(scale: a, child: c),
                  child: Icon(p.playing ? Icons.pause_rounded : Icons.play_arrow_rounded,
                      key: ValueKey(p.playing), size: 30),
                ),
              ),
              IconButton(onPressed: p.next, icon: const Icon(Icons.skip_next_rounded, size: 28)),
            ]),
          ),
          StreamBuilder<Duration>(
            stream: p.player.positionStream,
            builder: (_, s) {
              final d = p.player.duration?.inMilliseconds ?? 0;
              final v = d == 0 ? 0.0 : ((s.data?.inMilliseconds ?? 0) / d).clamp(0.0, 1.0);
              return LinearProgressIndicator(
                  value: v, minHeight: 2, backgroundColor: Colors.transparent, color: Colors.white70);
            },
          ),
        ]),
      ),
    );
  }
}
