import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'audius_api.dart';
import 'models.dart';

/// Home feed with stale-while-revalidate: the last feed is shown instantly
/// from disk, then replaced by fresh data from the network.
class Feed extends ChangeNotifier {
  final api = AudiusApi();
  List<Track> trending = [];
  bool loading = true;
  String? error;

  Future<void> load() async {
    final sp = await SharedPreferences.getInstance();
    final raw = sp.getString('feed.trending');
    if (raw != null) {
      try {
        trending = (jsonDecode(raw) as List).map((e) => Track.fromMap((e as Map).cast<String, dynamic>())).toList();
        loading = false;
        notifyListeners();
      } catch (_) {}
    }
    try {
      final fresh = await api.trending();
      trending = fresh;
      error = null;
      await sp.setString('feed.trending', jsonEncode(fresh.map((t) => t.toMap()).toList()));
    } catch (_) {
      if (trending.isEmpty) error = 'Не удалось загрузить. Проверьте интернет.';
    }
    loading = false;
    notifyListeners();
  }
}
