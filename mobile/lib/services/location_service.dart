import 'dart:async';
import 'package:geolocator/geolocator.dart';
import 'api_service.dart';

class LocationService {
  static Timer? _timer;
  static bool _isTracking = false;

  // ⏱ Changez ici : 1 = chaque seconde, 5 = chaque 5 secondes
  static const int _intervalSeconds = 1;

  // ── Vérifie et demande les permissions GPS ─────────────────
  static Future<bool> checkPermissions() async {
    bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) return false;

    LocationPermission permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
      if (permission == LocationPermission.denied) return false;
    }
    if (permission == LocationPermission.deniedForever) return false;
    return true;
  }

  // ── Démarre le tracking GPS avec timer fixe ────────────────
  static Future<void> startTracking() async {
    if (_isTracking) return;

    final hasPermission = await checkPermissions();
    if (!hasPermission) {
      print('❌ Permission GPS refusée');
      return;
    }

    _isTracking = true;

    // 🔁 Timer qui envoie la position toutes les N secondes
    _timer = Timer.periodic(Duration(seconds: _intervalSeconds), (_) async {
      try {
        final position = await Geolocator.getCurrentPosition(
          desiredAccuracy: LocationAccuracy.high,
        );
        print('📍 [${DateTime.now().toLocal()}] ${position.latitude}, ${position.longitude}');
        await ApiService.updatePosition(position.latitude, position.longitude);
      } catch (e) {
        print('⚠️ Erreur GPS: $e');
      }
    });

    print('✅ Tracking GPS démarré (toutes les $_intervalSeconds seconde(s))');
  }

  // ── Arrête le tracking GPS ─────────────────────────────────
  static Future<void> stopTracking() async {
    _timer?.cancel();
    _timer = null;
    _isTracking = false;
    print('⛔ Tracking GPS arrêté');
  }

  // ── Récupère la position actuelle une fois ─────────────────
  static Future<Position?> getCurrentPosition() async {
    final hasPermission = await checkPermissions();
    if (!hasPermission) return null;
    return await Geolocator.getCurrentPosition(
      desiredAccuracy: LocationAccuracy.high,
    );
  }

  static bool get isTracking => _isTracking;
}