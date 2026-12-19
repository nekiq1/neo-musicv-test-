import 'dart:io' show Platform;
import 'package:flutter/foundation.dart';
import 'package:purchases_flutter/purchases_flutter.dart';

/// Subscriptions via RevenueCat (App Store / Google Play / Mac App Store).
/// Entitlement id in the RevenueCat dashboard: "pro".
/// Windows is not supported by RevenueCat: sell there via web checkout
/// (Stripe / Paddle) and unlock with a license key (not implemented yet).
class Billing extends ChangeNotifier {
  bool isPro = false;
  Offerings? offerings;
  String? message;

  static bool get supported => !kIsWeb && (Platform.isAndroid || Platform.isIOS || Platform.isMacOS);

  Future<void> init() async {
    if (!supported) return;
    const key = String.fromEnvironment('RC_KEY');
    if (key.isEmpty) return;
    try {
      await Purchases.configure(PurchasesConfiguration(key));
      Purchases.addCustomerInfoUpdateListener(_apply);
      _apply(await Purchases.getCustomerInfo());
      offerings = await Purchases.getOfferings();
      notifyListeners();
    } catch (e) {
      message = 'Магазин недоступен';
    }
  }

  void _apply(CustomerInfo i) {
    isPro = i.entitlements.active.containsKey('pro');
    notifyListeners();
  }

  Future<void> buy(Package p) async {
    try {
      _apply(await Purchases.purchasePackage(p));
    } catch (_) {
      message = 'Покупка отменена';
      notifyListeners();
    }
  }

  Future<void> restore() async {
    try {
      _apply(await Purchases.restorePurchases());
    } catch (_) {}
  }

  /// Debug builds only: lets you test Pro features without a store.
  void debugUnlock() {
    if (!kDebugMode) return;
    isPro = true;
    notifyListeners();
  }
}
