import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../services/api_service.dart';
import 'home_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _usernameController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _loading  = false;
  bool _showPass = false;
  String _error  = '';

  Future<void> _login() async {
    setState(() { _loading = true; _error = ''; });

    final result = await ApiService.login(
      _usernameController.text.trim(),
      _passwordController.text.trim(),
    );

    setState(() { _loading = false; });

    if (result['success']) {
      if (!mounted) return;
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(builder: (_) => const HomeScreen()),
      );
    } else {
      setState(() { _error = result['error'] ?? 'Erreur de connexion'; });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      // ── Couleur de fond : dark navy comme le React ──
      backgroundColor: const Color(0xFF0A0C14),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const SizedBox(height: 60),

              // ── Logo — gradient accent→gold comme le React ──
              Center(
                child: Column(
                  children: [
                    Container(
                      width: 68,
                      height: 68,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(18),
                        gradient: const LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: [Color(0xFFE8472A), Color(0xFFF5A623)],
                        ),
                        boxShadow: const [
                          BoxShadow(
                            color: Color(0x66E8472A),
                            blurRadius: 28,
                            offset: Offset(0, 8),
                          ),
                        ],
                      ),
                      child: const Center(
                        child: Text('🚚', style: TextStyle(fontSize: 32)),
                      ),
                    ),
                    const SizedBox(height: 16),
                    const Text(
                      'DelivTrack',
                      style: TextStyle(
                        color: Color(0xFFF0F2FF),
                        fontSize: 26,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -1.0,
                      ),
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      'PLATEFORME DE LIVRAISON',
                      style: TextStyle(
                        color: Color(0xFF6B7194),
                        fontSize: 11,
                        letterSpacing: 1.8,
                        fontFamily: 'monospace',
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 36),

              // ── Formulaire — cadre card dark avec barre teal→accent→gold ──
              Container(
                decoration: BoxDecoration(
                  color: const Color(0xFF151929),
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: const Color(0xFF1E2436)),
                  boxShadow: const [
                    BoxShadow(
                      color: Color(0x80000000),
                      blurRadius: 64,
                      offset: Offset(0, 24),
                    ),
                  ],
                ),
                clipBehavior: Clip.antiAlias,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [

                    // Barre colorée teal → accent → gold (identique React)
                    Container(
                      height: 3,
                      decoration: const BoxDecoration(
                        gradient: LinearGradient(
                          colors: [
                            Color(0xFF00D4AA),
                            Color(0xFFE8472A),
                            Color(0xFFF5A623),
                          ],
                        ),
                      ),
                    ),

                    Padding(
                      padding: const EdgeInsets.all(28),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Bon retour 👋',
                            style: TextStyle(
                              color: Color(0xFFF0F2FF),
                              fontSize: 21,
                              fontWeight: FontWeight.w700,
                              letterSpacing: -0.5,
                            ),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'Connectez-vous pour accéder à votre espace.',
                            style: TextStyle(
                              color: Color(0xFF6B7194),
                              fontSize: 13,
                            ),
                          ),
                          const SizedBox(height: 26),

                          // Username
                          const Text(
                            "NOM D'UTILISATEUR",
                            style: TextStyle(
                              color: Color(0xFF6B7194),
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.8,
                            ),
                          ),
                          const SizedBox(height: 8),
                          TextField(
                            controller: _usernameController,
                            style: const TextStyle(color: Color(0xFFF0F2FF)),
                            decoration: InputDecoration(
                              filled: true,
                              fillColor: const Color(0xFF10131F),
                              hintText: 'nom d’utilisateur',
                              hintStyle: const TextStyle(color: Color(0xFF6B7194)),
                              prefixIcon: const Padding(
                                padding: EdgeInsets.only(left: 14, right: 8),
                                child: Text('👤', style: TextStyle(fontSize: 16)),
                              ),
                              prefixIconConstraints: const BoxConstraints(minWidth: 0, minHeight: 0),
                              enabledBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(10),
                                borderSide: const BorderSide(color: Color(0xFF1E2436), width: 1.5),
                              ),
                              focusedBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(10),
                                borderSide: const BorderSide(color: Color(0xFF00D4AA), width: 1.5),
                              ),
                            ),
                          ),

                          const SizedBox(height: 18),

                          // Password
                          const Text(
                            'MOT DE PASSE',
                            style: TextStyle(
                              color: Color(0xFF6B7194),
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.8,
                            ),
                          ),
                          const SizedBox(height: 8),
                          TextField(
                            controller: _passwordController,
                            obscureText: !_showPass,
                            style: const TextStyle(color: Color(0xFFF0F2FF)),
                            decoration: InputDecoration(
                              filled: true,
                              fillColor: const Color(0xFF10131F),
                              hintText: '••••••••',
                              hintStyle: const TextStyle(color: Color(0xFF6B7194)),
                              prefixIcon: const Padding(
                                padding: EdgeInsets.only(left: 14, right: 8),
                                child: Text('🔒', style: TextStyle(fontSize: 16)),
                              ),
                              prefixIconConstraints: const BoxConstraints(minWidth: 0, minHeight: 0),
                              suffixIcon: IconButton(
                                icon: Icon(
                                  _showPass ? Icons.visibility_off : Icons.visibility,
                                  color: const Color(0xFF6B7194),
                                  size: 18,
                                ),
                                onPressed: () => setState(() => _showPass = !_showPass),
                              ),
                              enabledBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(10),
                                borderSide: const BorderSide(color: Color(0xFF1E2436), width: 1.5),
                              ),
                              focusedBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(10),
                                borderSide: const BorderSide(color: Color(0xFF00D4AA), width: 1.5),
                              ),
                            ),
                          ),

                          // Erreur
                          if (_error.isNotEmpty) ...[
                            const SizedBox(height: 12),
                            Container(
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(
                                color: const Color(0xFFE74C3C).withOpacity(0.12),
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(
                                  color: const Color(0xFFE74C3C).withOpacity(0.30)),
                              ),
                              child: Row(
                                children: [
                                  const Icon(Icons.warning_amber_rounded,
                                    color: Color(0xFFE74C3C), size: 16),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text(_error,
                                      style: const TextStyle(
                                        color: Color(0xFFE74C3C), fontSize: 13)),
                                  ),
                                ],
                              ),
                            ),
                          ],

                          const SizedBox(height: 24),

                          // Bouton login — gradient accent→gold
                          SizedBox(
                            width: double.infinity,
                            height: 50,
                            child: _loading
                              ? Container(
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF1E2436),
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                  child: const Center(
                                    child: SizedBox(
                                      width: 20, height: 20,
                                      child: CircularProgressIndicator(
                                        color: Colors.white, strokeWidth: 2.5),
                                    ),
                                  ),
                                )
                              : GestureDetector(
                                  onTap: _login,
                                  child: Container(
                                    decoration: BoxDecoration(
                                      gradient: const LinearGradient(
                                        colors: [Color(0xFFE8472A), Color(0xFFF5A623)],
                                      ),
                                      borderRadius: BorderRadius.circular(10),
                                      boxShadow: const [
                                        BoxShadow(
                                          color: Color(0x66E8472A),
                                          blurRadius: 18,
                                          offset: Offset(0, 4),
                                        ),
                                      ],
                                    ),
                                    child: const Center(
                                      child: Text(
                                        '→ Se connecter',
                                        style: TextStyle(
                                          color: Colors.white,
                                          fontSize: 15,
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}