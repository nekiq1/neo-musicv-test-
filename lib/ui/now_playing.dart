import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../player/player_controller.dart';
import '../theme.dart';
import 'widgets.dart';

class NowPlaying extends StatelessWidget {
  const NowPlaying({super.key});

  @override
  Widget build(BuildContext context) {
    final p = context.watch<PlayerController>();
    final t = p.current;
    if (t == null) return const Scaffold();
    final width = MediaQuery.sizeOf(context).width;
    final art = (width - 56).clamp(200.0, 420.0);

    return Dismissible(
      key: const ValueKey('np'),
      direction: DismissDirection.down,
      onDismissed: (_) => Navigator.of(context).pop(),
      child: Scaffold(
        body: Stack(children: [
          Positioned.fill(child: Aurora(seed: t.id, strength: .75)),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 28),
              child: Column(children: [
                const SizedBox(height: 10),
                Container(
                    width: 42, height: 5,
                    decoration: BoxDecoration(color: Colors.white30, borderRadius: BorderRadius.circular(3))),
                const Spacer(),
                // Apple Music style: artwork grows when playing, shrinks on pause.
                AnimatedScale(
                  scale: p.playing ? 1 : .84,
                  duration: const Duration(milliseconds: 520),
                  curve: Curves.easeOutBack,
                  child: Hero(
                    tag: 'np-art',
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(28),
                        boxShadow: [
                          BoxShadow(
                              color: Neo.accent(t.id).withValues(alpha: p.playing ? .55 : .2),
                              blurRadius: 60,
                              offset: const Offset(0, 24)),
                        ],
                      ),
                      child: Art(url: t.art480, size: art, radius: 28),
                    ),
                  ),
                ),
                const Spacer(),
                Align(
                  alignment: Alignment.centerLeft,
                  child: AnimatedSwitcher(
                    duration: const Duration(milliseconds: 300),
                    child: Column(
                      key: ValueKey(t.id),
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(t.title, maxLines: 2, overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800, letterSpacing: -.4)),
                        const SizedBox(height: 4),
                        Text(t.artist, style: const TextStyle(fontSize: 17, color: Colors.white60)),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 18),
                _SeekBar(p: p),
                const SizedBox(height: 12),
                Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [
                  IconButton(iconSize: 42, onPressed: p.previous, icon: const Icon(Icons.skip_previous_rounded)),
                  GestureDetector(
                    onTap: p.toggle,
                    child: Container(
                      width: 78, height: 78,
                      decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle),
                      child: AnimatedSwitcher(
                        duration: const Duration(milliseconds: 220),
                        transitionBuilder: (c, a) => ScaleTransition(scale: a, child: c),
                        child: Icon(p.playing ? Icons.pause_rounded : Icons.play_arrow_rounded,
                            key: ValueKey(p.playing), size: 46, color: Colors.black),
                      ),
                    ),
                  ),
                  IconButton(iconSize: 42, onPressed: p.next, icon: const Icon(Icons.skip_next_rounded)),
                ]),
                const SizedBox(height: 36),
              ]),
            ),
          ),
        ]),
      ),
    );
  }
}

class _SeekBar extends StatelessWidget {
  final PlayerController p;
  const _SeekBar({required this.p});

  String _fmt(Duration d) =>
      '${d.inMinutes}:${(d.inSeconds % 60).toString().padLeft(2, '0')}';

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<Duration>(
      stream: p.player.positionStream,
      builder: (_, s) {
        final pos = s.data ?? Duration.zero;
        final dur = p.player.duration ?? Duration.zero;
        final max = dur.inMilliseconds <= 0 ? 1.0 : dur.inMilliseconds.toDouble();
        return Column(children: [
          SliderTheme(
            data: SliderTheme.of(context).copyWith(
              trackHeight: 4,
              thumbShape: const RoundSliderThumbShape(enabledThumbRadius: 5),
              overlayShape: SliderComponentShape.noOverlay,
              activeTrackColor: Colors.white,
              inactiveTrackColor: Colors.white24,
              thumbColor: Colors.white,
            ),
            child: Slider(
              value: pos.inMilliseconds.toDouble().clamp(0.0, max).toDouble(),
              max: max,
              onChanged: (v) => p.player.seek(Duration(milliseconds: v.round())),
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 6),
            child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              Text(_fmt(pos), style: const TextStyle(color: Colors.white54, fontSize: 12)),
              Text(_fmt(dur), style: const TextStyle(color: Colors.white54, fontSize: 12)),
            ]),
          ),
        ]);
      },
    );
  }
}
