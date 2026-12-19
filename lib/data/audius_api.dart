import 'dart:convert';
import 'package:http/http.dart' as http;
import 'models.dart';

/// Catalog source. Audius is an open music network with a free public API.
/// Keep this class as the only place that knows about the source, so the
/// catalog can be swapped (Jamendo, own storage, licensed provider).
class AudiusApi {
  static const _host = 'https://api.audius.co';
  static const _app = 'NeoMusic';
  final http.Client _c = http.Client();

  Future<List<Track>> trending({int limit = 30}) => _list('/v1/tracks/trending', {'limit': '$limit'});

  Future<List<Track>> search(String q) => _list('/v1/tracks/search', {'query': q, 'limit': '30'});

  String streamUrl(String id) => '$_host/v1/tracks/$id/stream?app_name=$_app';

  Future<List<Track>> _list(String path, Map<String, String> q) async {
    final uri = Uri.parse('$_host$path').replace(queryParameters: {...q, 'app_name': _app});
    final r = await _c.get(uri).timeout(const Duration(seconds: 10));
    if (r.statusCode != 200) throw Exception('HTTP ${r.statusCode}');
    final data = (jsonDecode(r.body)['data'] as List).cast<Map<String, dynamic>>();
    return data.where((j) => j['is_streamable'] != false).map(Track.fromApi).toList();
  }
}
