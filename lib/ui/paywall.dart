import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../billing/billing.dart';

void showPaywall(BuildContext context) {
  showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    backgroundColor: const Color(0xFF14141C),
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(28))),
    builder: (_) => const _Paywall(),
  );
}

class _Paywall extends StatelessWidget {
  const _Paywall();

  @override
  Widget build(BuildContext context) {
    final b = context.watch<Billing>();
    final packages = b.offerings?.current?.availablePackages ?? [];
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(24, 24, 24, 16),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('Neo Pro', style: TextStyle(fontSize: 30, fontWeight: FontWeight.w900, letterSpacing: -.5)),
          const SizedBox(height: 6),
          const Text('Больше стиля и свободы', style: TextStyle(color: Colors.white60)),
          const SizedBox(height: 18),
          for (final f in const [
            'Палитры Neon, Sunset и Mono',
            'Безлимитный офлайн-кэш (в разработке)',
            'Эксклюзивные motion-темы (в разработке)',
          ])
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 5),
              child: Row(children: [
                const Icon(Icons.check_circle_rounded, color: Color(0xFF7C5CFF), size: 20),
                const SizedBox(width: 10),
                Expanded(child: Text(f)),
              ]),
            ),
          const SizedBox(height: 18),
          if (packages.isEmpty)
            Text(
              Billing.supported
                  ? 'Тарифы пока не загрузились. Проверьте ключ RevenueCat и интернет.'
                  : 'Подписка на этой платформе пока недоступна.',
              style: const TextStyle(color: Colors.white54),
            ),
          for (final p in packages)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: SizedBox(
                width: double.infinity,
                child: FilledButton(
                  style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16)),
                  onPressed: () async {
                    await b.buy(p);
                    if (b.isPro && context.mounted) Navigator.pop(context);
                  },
                  child: Text('${p.storeProduct.title.split('(').first.trim()} · ${p.storeProduct.priceString}'),
                ),
              ),
            ),
          if (kDebugMode)
            TextButton(
                onPressed: () {
                  b.debugUnlock();
                  Navigator.pop(context);
                },
                child: const Text('Debug: включить Pro')),
          if (Billing.supported) TextButton(onPressed: b.restore, child: const Text('Восстановить покупки')),
        ]),
      ),
    );
  }
}
