import 'dart:ui';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../data/models.dart';
import '../player/player_controller.dart';
import '../theme.dart';

/// Animated gradient that follows the current track's colour.
class Aurora extends StatelessWidget {
  final String seed;
  final double strength;
  const Aurora({super.key, required this.seed, this.strength = .5});

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<int>(
      valueListenable: Neo.palette,
      builder: (_, __, ___) => AnimatedContainer(
        duration: const Duration(milliseconds: 800),
        curve: Curves.easeInOut,
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            stops: const [0, .65],
            colors: [Neo.accent(seed).withValues(alpha: strength), Neo.bg],
          ),
        ),
      ),
    );
  }
}

class Art extends StatelessWidget {
  final String? url;
  final double size, radius;
  const Art({super.key, required this.url, required this.size, this.radius = 14});

  @override
  Widget build(BuildContext context) {
    final px = (size * MediaQuery.devicePixelRatioOf(context)).round();
    return ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: SizedBox(
        width: size,
        height: size,
        child: url == null
            ? const ColoredBox(color: Neo.surface, child: Icon(Icons.music_note_rounded, color: Colors.white38))
            : CachedNetworkImage(
                imageUrl: url!,
                fit: BoxFit.cover,
                memCacheWidth: px,
                fadeInDuration: const Duration(milliseconds: 250),
                placeholder: (_, __) => const ColoredBox(color: Neo.surface),
                errorWidget: (_, __, ___) => const ColoredBox(color: Neo.surface),
              ),
      ),
    );
  }
}

/// Fade + slide-in with a small delay per index.
class Stagger extends StatelessWidget {
  final int i;
  final Widget child;
  const Stagger({super.key, required this.i, required this.child});

  @override
  Widget build(BuildContext context) {
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: Duration(milliseconds: 380 + i.clamp(0, 8) * 55),
      curve: Curves.easeOutCubic,
      builder: (_, v, c) => Opacity(
        opacity: v,
        child: Transform.translate(offset: Offset(0, 22 * (1 - v)), child: c),
      ),
      child: child,
    );
  }
}

/// Scales down slightly while pressed.
class Pressable extends StatefulWidget {
  final VoidCallback onTap;
  final Widget child;
  const Pressable({super.key, required this.onTap, required this.child});

  @override
  State<Pressable> createState() => _PressableState();
}

class _PressableState extends State<Pressable> {
  bool _down = false;
  @override
  Widget build(BuildContext context) => GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: (_) => setState(() => _down = true),
        onTapCancel: () => setState(() => _down = false),
        onTapUp: (_) => setState(() => _down = false),
        onTap: widget.onTap,
        child: AnimatedScale(
          scale: _down ? .96 : 1,
          duration: const Duration(milliseconds: 140),
          curve: Curves.easeOut,
          child: widget.child,
        ),
      );
}

class TrackTile extends StatelessWidget {
  final Track track;
  final VoidCallback onTap;
  const TrackTile({super.key, required this.track, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final playingId = context.select<PlayerController, String?>((p) => p.current?.id);
    final active = playingId == track.id;
    return Pressable(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 7),
        child: Row(children: [
          Art(url: track.art150, size: 54, radius: 12),
          const SizedBox(width: 14),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(track.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w600,
                      color: active ? Neo.accent(track.id) : Colors.white)),
              const SizedBox(height: 2),
              Text(track.artist,
                  maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white54)),
            ]),
          ),
          if (active) Icon(Icons.graphic_eq_rounded, color: Neo.accent(track.id)),
        ]),
      ),
    );
  }
}

class Glass extends StatelessWidget {
  final Widget child;
  final double radius;
  const Glass({super.key, required this.child, this.radius = 22});

  @override
  Widget build(BuildContext context) => ClipRRect(
        borderRadius: BorderRadius.circular(radius),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 26, sigmaY: 26),
          child: Container(
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: .09),
              borderRadius: BorderRadius.circular(radius),
              border: Border.all(color: Colors.white.withValues(alpha: .12)),
            ),
            child: child,
          ),
        ),
      );
}
