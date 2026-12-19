import 'dart:math';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../billing/billing.dart';
import '../data/feed.dart';
import '../player/player_controller.dart';
import '../theme.dart';
import 'paywall.dart';
import 'widgets.dart';

class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) {
    final feed = context.watch<Feed>();
    final billing = context.watch<Billing>();
    final player = context.read<PlayerController>();
    final tracks = feed.trending;
    final top = min(10, tracks.length);

    return CustomScrollView(slivers: [
      SliverAppBar.large(
        backgroundColor: Colors.transparent,
        surfaceTintColor: Colors.transparent,
        title: const Text('Neo Music', style: TextStyle(fontWeight: FontWeight.w800, letterSpacing: -.5)),
        actions: [
          IconButton(
            tooltip: 'Палитры',
            icon: Icon(billing.isPro ? Icons.palette_rounded : Icons.workspace_premium_rounded),
            onPressed: () {
              if (!billing.isPro) {
                showPaywall(context);
              } else {
                Neo.palette.value = (Neo.palette.value + 1) % 4;
              }
            },
          ),
          const SizedBox(width: 8),
        ],
      ),
      if (feed.loading && tracks.isEmpty)
        const SliverToBoxAdapter(
            child: Padding(padding: EdgeInsets.all(48), child: Center(child: CircularProgressIndicator()))),
      if (feed.error != null)
        SliverToBoxAdapter(
            child: Padding(
                padding: const EdgeInsets.all(24),
                child: Text(feed.error!, style: const TextStyle(color: Colors.white54)))),
      if (tracks.isNotEmpty) ...[
        const SliverToBoxAdapter(child: _Title('Сейчас в тренде')),
        SliverToBoxAdapter(
          child: SizedBox(
            height: 218,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 20),
              itemCount: top,
              separatorBuilder: (_, __) => const SizedBox(width: 14),
              itemBuilder: (_, i) {
                final t = tracks[i];
                return Stagger(
                  i: i,
                  child: Pressable(
                    onTap: () => player.playQueue(tracks, i),
                    child: SizedBox(
                      width: 156,
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Art(url: t.art480, size: 156, radius: 20),
                        const SizedBox(height: 10),
                        Text(t.title, maxLines: 1, overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontWeight: FontWeight.w700)),
                        Text(t.artist, maxLines: 1, overflow: TextOverflow.ellipsis,
                            style: const TextStyle(color: Colors.white54, fontSize: 13)),
                      ]),
                    ),
                  ),
                );
              },
            ),
          ),
        ),
        const SliverToBoxAdapter(child: _Title('Для вас')),
        SliverList.builder(
          itemCount: tracks.length - top,
          itemBuilder: (_, i) {
            final idx = i + top;
            return Stagger(i: i, child: TrackTile(track: tracks[idx], onTap: () => player.playQueue(tracks, idx)));
          },
        ),
      ],
      const SliverToBoxAdapter(child: SizedBox(height: 110)),
    ]);
  }
}

class _Title extends StatelessWidget {
  final String text;
  const _Title(this.text);
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 18, 20, 12),
        child: Text(text, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, letterSpacing: -.3)),
      );
}
