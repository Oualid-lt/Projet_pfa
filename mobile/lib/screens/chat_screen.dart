import 'dart:async';
import 'package:flutter/material.dart';
import '../services/api_service.dart';

// ─────────────────────────────────────────────
// Couleurs identiques à home_screen.dart
// ─────────────────────────────────────────────
class _Dark {
  static const bg      = Color(0xFF0A0C14);
  static const surface = Color(0xFF10131F);
  static const card    = Color(0xFF151929);
  static const border  = Color(0xFF1E2436);
  static const text    = Color(0xFFF0F2FF);
  static const muted   = Color(0xFF6B7194);
  static const shadow  = Color(0x66000000);
}
class _Light {
  static const bg      = Color(0xFFF0F4FF);
  static const surface = Color(0xFFFFFFFF);
  static const card    = Color(0xFFFFFFFF);
  static const border  = Color(0xFFE2E8F4);
  static const text    = Color(0xFF0F172A);
  static const muted   = Color(0xFF94A3B8);
  static const shadow  = Color(0x14000000);
}

class _DT {
  static const teal    = Color(0xFF00D4AA);
  static const accent  = Color(0xFFE8472A);
  static const gold    = Color(0xFFF5A623);
  static const success = Color(0xFF2ECC71);
  static const danger  = Color(0xFFE74C3C);
  static const info    = Color(0xFF4A90D9);
  static const purple  = Color(0xFF6366F1);
  static const amber   = Color(0xFFF59E0B);
}

class _TK {
  final bool isDark;
  const _TK(this.isDark);
  Color get bg      => isDark ? _Dark.bg      : _Light.bg;
  Color get surface => isDark ? _Dark.surface : _Light.surface;
  Color get card    => isDark ? _Dark.card    : _Light.card;
  Color get border  => isDark ? _Dark.border  : _Light.border;
  Color get text    => isDark ? _Dark.text    : _Light.text;
  Color get muted   => isDark ? _Dark.muted   : _Light.muted;
  Color get shadow  => isDark ? _Dark.shadow  : _Light.shadow;
}

// ─────────────────────────────────────────────
// ChatScreen — écran principal du chat
// ─────────────────────────────────────────────
class ChatScreen extends StatefulWidget {
  final bool isDark;
  const ChatScreen({super.key, required this.isDark});

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  List<dynamic>  _contacts     = [];
  Map<String, dynamic>? _contactActif;
  List<dynamic>  _messages     = [];
  bool  _loadingContacts = false;
  bool  _loadingMessages = false;
  int   _nonLus          = 0;

  final _msgCtrl      = TextEditingController();
  final _scrollCtrl   = ScrollController();
  Timer? _timerMessages;
  Timer? _timerNonLus;

  _TK get tk => _TK(widget.isDark);

  @override
  void initState() {
    super.initState();
    _fetchContacts();
    _fetchNonLus();
    // Polling non-lus toutes les 5s
    _timerNonLus = Timer.periodic(
      const Duration(seconds: 5), (_) => _fetchNonLus(),
    );
  }

  @override
  void dispose() {
    _timerMessages?.cancel();
    _timerNonLus?.cancel();
    _msgCtrl.dispose();
    _scrollCtrl.dispose();
    super.dispose();
  }

  // ── API calls ──────────────────────────────

  Future<void> _fetchContacts() async {
    setState(() => _loadingContacts = true);
    try {
      final data = await ApiService.getChatContacts();
      setState(() => _contacts = data);
    } catch (e) {
      debugPrint('Erreur contacts: $e');
    } finally {
      setState(() => _loadingContacts = false);
    }
  }

  Future<void> _fetchNonLus() async {
  try {
    final data = await ApiService.getChatNonLus();
    setState(() => _nonLus = (data as num?)?.toInt() ?? 0);
  } catch (_) {}
}

  Future<void> _fetchMessages(int contactId) async {
    setState(() => _loadingMessages = true);
    try {
      final data = await ApiService.getChatMessages(contactId);
      setState(() => _messages = data);
      _scrollToBottom();
      _fetchContacts(); // refresh les badges
    } catch (e) {
      debugPrint('Erreur messages: $e');
    } finally {
      setState(() => _loadingMessages = false);
    }
  }

  Future<void> _envoyerMessage() async {
    final texte = _msgCtrl.text.trim();
    if (texte.isEmpty || _contactActif == null) return;
    _msgCtrl.clear();
    try {
      await ApiService.envoyerMessage(_contactActif!['id'], texte);
      await _fetchMessages(_contactActif!['id']);
    } catch (e) {
      _showSnack('❌ Erreur envoi', _DT.danger);
    }
  }

  void _selectContact(Map<String, dynamic> contact) {
    setState(() {
      _contactActif = contact;
      _messages     = [];
    });
    _fetchMessages(contact['id']);

    // Polling messages toutes les 3s
    _timerMessages?.cancel();
    _timerMessages = Timer.periodic(
      const Duration(seconds: 3),
      (_) {
        if (_contactActif != null) _fetchMessages(_contactActif!['id']);
      },
    );
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollCtrl.hasClients) {
        _scrollCtrl.animateTo(
          _scrollCtrl.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  void _showSnack(String msg, Color color) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      content: Text(msg,
          style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
      backgroundColor: color.withOpacity(0.92),
      behavior: SnackBarBehavior.floating,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      margin: const EdgeInsets.all(16),
    ));
  }

  // ── Helpers couleur/rôle ───────────────────

  Color _roleColor(String? role) {
    switch (role) {
      case 'admin':   return _DT.purple;
      case 'livreur': return _DT.amber;
      default:        return _DT.teal;
    }
  }

  String _roleLabel(String? role) {
    switch (role) {
      case 'admin':   return 'Admin';
      case 'livreur': return 'Livreur';
      default:        return 'Client';
    }
  }

  // ── Build ──────────────────────────────────

  @override
  Widget build(BuildContext context) {
    return _contactActif == null
        ? _buildListeContacts()
        : _buildConversation();
  }

  // ── Liste des contacts ─────────────────────

  Widget _buildListeContacts() {
    return RefreshIndicator(
      onRefresh: _fetchContacts,
      color: _DT.teal,
      backgroundColor: tk.card,
      child: Column(children: [
        // Header
        Container(
          width: double.infinity,
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
          decoration: BoxDecoration(
            color: tk.surface,
            border: Border(bottom: BorderSide(color: tk.border)),
          ),
          child: Row(children: [
            Text('Conversations',
                style: TextStyle(
                    fontSize: 17, fontWeight: FontWeight.bold, color: tk.text)),
            const Spacer(),
            if (_nonLus > 0)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                    color: _DT.danger,
                    borderRadius: BorderRadius.circular(20)),
                child: Text('$_nonLus non lus',
                    style: const TextStyle(
                        color: Colors.white,
                        fontSize: 12,
                        fontWeight: FontWeight.bold)),
              ),
          ]),
        ),

        Expanded(
          child: _loadingContacts
              ? Center(
                  child: CircularProgressIndicator(
                      color: _DT.teal, backgroundColor: tk.border))
              : _contacts.isEmpty
                  ? _buildEmpty('💬', 'Aucune conversation disponible')
                  : ListView.builder(
                      padding: const EdgeInsets.all(12),
                      itemCount: _contacts.length,
                      itemBuilder: (_, i) =>
                          _buildContactTile(_contacts[i]),
                    ),
        ),
      ]),
    );
  }

  Widget _buildContactTile(Map<String, dynamic> contact) {
    final role       = contact['role'] as String?;
    final nom        = contact['nom'] as String? ?? '?';
    final nonLus     = contact['non_lus'] as int? ?? 0;
    final dernierMsg = contact['dernier_msg'] as String?;

    return GestureDetector(
      onTap: () => _selectContact(contact),
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: tk.card,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: tk.border),
          boxShadow: [BoxShadow(color: tk.shadow, blurRadius: 6)],
        ),
        child: Row(children: [
          // Avatar
          Container(
            width: 44, height: 44,
            decoration: BoxDecoration(
              color: _roleColor(role).withOpacity(0.15),
              shape: BoxShape.circle,
              border: Border.all(
                  color: _roleColor(role).withOpacity(0.4), width: 1.5),
            ),
            child: Center(
              child: Text(
                nom.isNotEmpty ? nom[0].toUpperCase() : '?',
                style: TextStyle(
                    color: _roleColor(role),
                    fontWeight: FontWeight.bold,
                    fontSize: 17),
              ),
            ),
          ),
          const SizedBox(width: 12),

          // Infos
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(nom,
                    style: TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 14,
                        color: tk.text),
                    overflow: TextOverflow.ellipsis),
                const SizedBox(height: 2),
                Text(_roleLabel(role),
                    style: TextStyle(
                        color: _roleColor(role),
                        fontSize: 11,
                        fontWeight: FontWeight.w600)),
                if (dernierMsg != null && dernierMsg.isNotEmpty) ...[
                  const SizedBox(height: 3),
                  Text(dernierMsg,
                      style: TextStyle(color: tk.muted, fontSize: 12),
                      overflow: TextOverflow.ellipsis,
                      maxLines: 1),
                ],
              ],
            ),
          ),

          // Badge non-lus
          if (nonLus > 0)
            Container(
              padding:
                  const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                  color: _DT.danger,
                  borderRadius: BorderRadius.circular(20)),
              child: Text('$nonLus',
                  style: const TextStyle(
                      color: Colors.white,
                      fontSize: 11,
                      fontWeight: FontWeight.bold)),
            )
          else
            Icon(Icons.chevron_right_rounded, color: tk.muted, size: 20),
        ]),
      ),
    );
  }

  // ── Conversation ───────────────────────────

  Widget _buildConversation() {
    final role = _contactActif!['role'] as String?;
    final nom  = _contactActif!['nom'] as String? ?? '?';

    return Column(children: [
      // Header conversation
      Container(
        padding: const EdgeInsets.fromLTRB(8, 12, 16, 12),
        decoration: BoxDecoration(
          color: tk.surface,
          border: Border(bottom: BorderSide(color: tk.border)),
          boxShadow: [BoxShadow(color: tk.shadow, blurRadius: 4)],
        ),
        child: Row(children: [
          // Retour
          IconButton(
            icon: Icon(Icons.arrow_back_ios_rounded,
                color: _DT.teal, size: 20),
            onPressed: () {
              _timerMessages?.cancel();
              setState(() {
                _contactActif = null;
                _messages     = [];
              });
              _fetchContacts();
            },
          ),
          // Avatar
          Container(
            width: 36, height: 36,
            decoration: BoxDecoration(
              color: _roleColor(role).withOpacity(0.15),
              shape: BoxShape.circle,
              border: Border.all(
                  color: _roleColor(role).withOpacity(0.4), width: 1.5),
            ),
            child: Center(
              child: Text(
                nom.isNotEmpty ? nom[0].toUpperCase() : '?',
                style: TextStyle(
                    color: _roleColor(role),
                    fontWeight: FontWeight.bold,
                    fontSize: 14),
              ),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(nom,
                    style: TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 14,
                        color: tk.text)),
                Text(_roleLabel(role),
                    style: TextStyle(
                        color: _roleColor(role),
                        fontSize: 11,
                        fontWeight: FontWeight.w600)),
              ],
            ),
          ),
          // Indicateur polling
          Container(
            padding:
                const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(
              color: _DT.teal.withOpacity(0.12),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: _DT.teal.withOpacity(0.3)),
            ),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              Container(
                  width: 5, height: 5,
                  decoration: const BoxDecoration(
                      color: _DT.teal, shape: BoxShape.circle)),
              const SizedBox(width: 4),
              const Text('EN DIRECT',
                  style: TextStyle(
                      color: _DT.teal,
                      fontSize: 9,
                      fontWeight: FontWeight.bold)),
            ]),
          ),
        ]),
      ),

      // Liste des messages
      Expanded(
        child: _loadingMessages && _messages.isEmpty
            ? Center(
                child: CircularProgressIndicator(
                    color: _DT.teal, backgroundColor: tk.border))
            : _messages.isEmpty
                ? _buildEmpty('👋', 'Commencez la conversation !')
                : ListView.builder(
                    controller: _scrollCtrl,
                    padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
                    itemCount: _messages.length,
                    itemBuilder: (_, i) =>
                        _buildBubble(_messages[i]),
                  ),
      ),

      // Zone saisie
      _buildInputZone(),
    ]);
  }

  Widget _buildBubble(Map<String, dynamic> msg) {
    final isMoi      = msg['type_message'] == 'envoye';
    final contenu    = msg['contenu'] as String? ?? '';
    final lu         = msg['lu'] as bool? ?? false;
    final expediteur = msg['expediteur_nom'] as String? ?? '';
    final role       = _contactActif!['role'] as String?;

    // Heure
    String heure = '';
    try {
      final dt = DateTime.parse(msg['created_at']);
      heure =
          '${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}';
    } catch (_) {}

    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        mainAxisAlignment:
            isMoi ? MainAxisAlignment.end : MainAxisAlignment.start,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          // Avatar contact (messages reçus)
          if (!isMoi) ...[
            Container(
              width: 28, height: 28,
              decoration: BoxDecoration(
                color: _roleColor(role).withOpacity(0.15),
                shape: BoxShape.circle,
                border: Border.all(
                    color: _roleColor(role).withOpacity(0.4), width: 1),
              ),
              child: Center(
                child: Text(
                  (_contactActif!['nom'] as String? ?? '?')[0].toUpperCase(),
                  style: TextStyle(
                      color: _roleColor(role),
                      fontWeight: FontWeight.bold,
                      fontSize: 11),
                ),
              ),
            ),
            const SizedBox(width: 8),
          ],

          // Bulle
          Container(
            constraints: BoxConstraints(
                maxWidth: MediaQuery.of(context).size.width * 0.68),
            padding:
                const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: isMoi ? _DT.purple : tk.card,
              borderRadius: BorderRadius.only(
                topLeft:     const Radius.circular(18),
                topRight:    const Radius.circular(18),
                bottomLeft:  Radius.circular(isMoi ? 18 : 4),
                bottomRight: Radius.circular(isMoi ? 4 : 18),
              ),
              boxShadow: [
                BoxShadow(
                    color: tk.shadow,
                    blurRadius: 4,
                    offset: const Offset(0, 2))
              ],
              border: isMoi
                  ? null
                  : Border.all(color: tk.border, width: 1),
            ),
            child: Column(
              crossAxisAlignment: isMoi
                  ? CrossAxisAlignment.end
                  : CrossAxisAlignment.start,
              children: [
                // Nom expéditeur
                Text(
                  isMoi ? 'Vous' : expediteur,
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    color: isMoi
                        ? Colors.white.withOpacity(0.75)
                        : _roleColor(role),
                  ),
                ),
                const SizedBox(height: 4),

                // Contenu
                Text(
                  contenu,
                  style: TextStyle(
                    fontSize: 14,
                    color: isMoi ? Colors.white : tk.text,
                    height: 1.4,
                  ),
                ),
                const SizedBox(height: 4),

                // Heure + ticks
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      heure,
                      style: TextStyle(
                        fontSize: 10,
                        color: isMoi
                            ? Colors.white.withOpacity(0.6)
                            : tk.muted,
                      ),
                    ),
                    if (isMoi) ...[
                      const SizedBox(width: 4),
                      _TickWidget(lu: lu),
                    ],
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildInputZone() {
    return Container(
      padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
      decoration: BoxDecoration(
        color: tk.surface,
        border: Border(top: BorderSide(color: tk.border)),
      ),
      child: Row(children: [
        // Champ texte
        Expanded(
          child: Container(
            decoration: BoxDecoration(
              color: tk.card,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: tk.border, width: 1.5),
            ),
            child: TextField(
              controller: _msgCtrl,
              style: TextStyle(color: tk.text, fontSize: 14),
              maxLines: null,
              textInputAction: TextInputAction.send,
              onSubmitted: (_) => _envoyerMessage(),
              decoration: InputDecoration(
                hintText:
                    'Message à ${_contactActif?['nom'] ?? ''}...',
                hintStyle: TextStyle(color: tk.muted, fontSize: 14),
                border: InputBorder.none,
                contentPadding: const EdgeInsets.symmetric(
                    horizontal: 16, vertical: 10),
              ),
            ),
          ),
        ),
        const SizedBox(width: 8),

        // Bouton envoyer
        ValueListenableBuilder<TextEditingValue>(
          valueListenable: _msgCtrl,
          builder: (_, val, __) {
            final hasText = val.text.trim().isNotEmpty;
            return GestureDetector(
              onTap: hasText ? _envoyerMessage : null,
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                width: 44, height: 44,
                decoration: BoxDecoration(
                  color: hasText
                      ? _DT.purple
                      : _DT.purple.withOpacity(0.3),
                  shape: BoxShape.circle,
                ),
                child: Icon(
                  Icons.send_rounded,
                  color: hasText
                      ? Colors.white
                      : Colors.white.withOpacity(0.5),
                  size: 20,
                ),
              ),
            );
          },
        ),
      ]),
    );
  }

  Widget _buildEmpty(String icon, String text) {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(icon, style: const TextStyle(fontSize: 48)),
          const SizedBox(height: 12),
          Text(text,
              style: TextStyle(color: tk.muted, fontSize: 14)),
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────
// Widget ticks style WhatsApp
// ─────────────────────────────────────────────
class _TickWidget extends StatelessWidget {
  final bool lu;
  const _TickWidget({required this.lu});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 18, height: 11,
      child: CustomPaint(painter: _TickPainter(lu: lu)),
    );
  }
}

class _TickPainter extends CustomPainter {
  final bool lu;
  const _TickPainter({required this.lu});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..strokeWidth = 1.6
      ..strokeCap   = StrokeCap.round
      ..strokeJoin  = StrokeJoin.round
      ..style       = PaintingStyle.stroke
      ..color = lu
          ? const Color(0xFF53BDEB)
          : Colors.white.withOpacity(0.6);

    // Premier tick
    final path1 = Path()
      ..moveTo(1, size.height * 0.45)
      ..lineTo(size.height * 0.35, size.height * 0.8)
      ..lineTo(size.width * 0.55, size.height * 0.1);
    canvas.drawPath(path1, paint);

    // Deuxième tick (si lu)
    if (lu) {
      final path2 = Path()
        ..moveTo(size.width * 0.32, size.height * 0.45)
        ..lineTo(size.width * 0.52, size.height * 0.8)
        ..lineTo(size.width * 0.98, size.height * 0.1);
      canvas.drawPath(path2, paint);
    }
  }

  @override
  bool shouldRepaint(_TickPainter old) => old.lu != lu;
}