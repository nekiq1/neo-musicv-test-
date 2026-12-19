import 'package:flutter/material.dart';
import 'package:just_audio_media_kit/just_audio_media_kit.dart';
import 'package:provider/provider.dart';
import 'billing/billing.dart';
import 'data/feed.dart';
import 'player/player_controller.dart';
import 'theme.dart';
import 'ui/shell.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  JustAudioMediaKit.ensureInitialized(); // Windows/Linux audio backend
  final billing = Billing()..init();
  runApp(MultiProvider(
    providers: [
      ChangeNotifierProvider(create: (_) => PlayerController()),
      ChangeNotifierProvider(create: (_) => Feed()..load()),
      ChangeNotifierProvider.value(value: billing),
    ],
    child: MaterialApp(
      title: 'Neo Music',
      debugShowCheckedModeBanner: false,
      theme: Neo.theme(),
      home: const Shell(),
    ),
  ));
}
