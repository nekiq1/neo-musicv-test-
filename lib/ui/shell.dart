import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../player/player_controller.dart';
import 'home_page.dart';
import 'mini_player.dart';
import 'search_page.dart';
import 'widgets.dart';

class Shell extends StatefulWidget {
  const Shell({super.key});
  @override
  State<Shell> createState() => _ShellState();
}

class _ShellState extends State<Shell> {
  int tab = 0;

  @override
  Widget build(BuildContext context) {
    final seed = context.select<PlayerController, String>((p) => p.current?.id ?? 'neo');
    return Scaffold(
      body: Stack(children: [
        Positioned.fill(child: Aurora(seed: seed, strength: .28)),
        AnimatedSwitcher(
          duration: const Duration(milliseconds: 280),
          child: tab == 0 ? const HomePage(key: ValueKey(0)) : const SearchPage(key: ValueKey(1)),
        ),
        const Positioned(left: 12, right: 12, bottom: 8, child: MiniPlayer()),
      ]),
      bottomNavigationBar: NavigationBar(
        selectedIndex: tab,
        onDestinationSelected: (i) => setState(() => tab = i),
        destinations: const [
          NavigationDestination(
              icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home_rounded), label: 'Главная'),
          NavigationDestination(
              icon: Icon(Icons.search_rounded), selectedIcon: Icon(Icons.search_rounded), label: 'Поиск'),
        ],
      ),
    );
  }
}
