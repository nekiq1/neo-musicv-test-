import 'package:flutter/material.dart';

class Neo {
  static const bg = Color(0xFF0B0B10);
  static const surface = Color(0xFF16161E);

  /// 0 = auto (from track), 1 = neon, 2 = sunset, 3 = mono. 1-3 are Pro.
  static final palette = ValueNotifier<int>(0);

  static int _hash(String s) => s.codeUnits.fold(7, (h, c) => (h * 31 + c) & 0x7fffffff);

  static Color accent(String seed) {
    switch (palette.value) {
      case 1:
        return const Color(0xFF00E5FF);
      case 2:
        return const Color(0xFFFF6A3D);
      case 3:
        return const Color(0xFF8A8A99);
    }
    return HSLColor.fromAHSL(1, (_hash(seed) % 360).toDouble(), .72, .5).toColor();
  }

  static ThemeData theme() => ThemeData(
        useMaterial3: true,
        brightness: Brightness.dark,
        scaffoldBackgroundColor: bg,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF7C5CFF),
          brightness: Brightness.dark,
          surface: bg,
        ),
        textTheme: Typography.whiteMountainView.apply(letterSpacingFactor: 1),
        navigationBarTheme: NavigationBarThemeData(
          backgroundColor: bg.withValues(alpha: .94),
          indicatorColor: Colors.white12,
          labelTextStyle: const WidgetStatePropertyAll(TextStyle(fontSize: 11, fontWeight: FontWeight.w600)),
        ),
      );
}
