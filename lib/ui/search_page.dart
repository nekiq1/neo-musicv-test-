import 'dart:async';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../data/audius_api.dart';
import '../data/models.dart';
import '../player/player_controller.dart';
import 'widgets.dart';

class SearchPage extends StatefulWidget {
  const SearchPage({super.key});
  @override
  State<SearchPage> createState() => _SearchPageState();
}

class _SearchPageState extends State<SearchPage> {
  final _api = AudiusApi();
  Timer? _debounce;
  List<Track> results = [];
  bool loading = false;
  String? error;

  void _onChanged(String q) {
    _debounce?.cancel();
    if (q.trim().isEmpty) {
      setState(() => results = []);
      return;
    }
    _debounce = Timer(const Duration(milliseconds: 350), () async {
      setState(() {
        loading = true;
        error = null;
      });
      try {
        final r = await _api.search(q.trim());
        if (mounted) setState(() => results = r);
      } catch (_) {
        if (mounted) setState(() => error = 'Ошибка поиска');
      }
      if (mounted) setState(() => loading = false);
    });
  }

  @override
  void dispose() {
    _debounce?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final player = context.read<PlayerController>();
    return SafeArea(
      child: Column(children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 8),
          child: TextField(
            onChanged: _onChanged,
            textInputAction: TextInputAction.search,
            decoration: InputDecoration(
              hintText: 'Треки, исполнители',
              prefixIcon: const Icon(Icons.search_rounded),
              filled: true,
              fillColor: Colors.white.withValues(alpha: .08),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide.none),
            ),
          ),
        ),
        if (loading) const LinearProgressIndicator(minHeight: 2),
        if (error != null) Padding(padding: const EdgeInsets.all(16), child: Text(error!)),
        Expanded(
          child: ListView.builder(
            padding: const EdgeInsets.only(bottom: 110),
            itemCount: results.length,
            itemBuilder: (_, i) => Stagger(
              i: i,
              child: TrackTile(track: results[i], onTap: () => player.playQueue(results, i)),
            ),
          ),
        ),
      ]),
    );
  }
}
