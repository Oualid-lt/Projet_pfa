import 'dart:async';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';
import '../services/api_service.dart';
import '../services/location_service.dart';
import 'login_screen.dart';
import 'chat_screen.dart';

// ─────────────────────────────────────────────
// Tokens de couleur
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

class DT {
  static const accent  = Color(0xFFE8472A);
  static const teal    = Color(0xFF00D4AA);
  static const gold    = Color(0xFFF5A623);
  static const success = Color(0xFF2ECC71);
  static const danger  = Color(0xFFE74C3C);
  static const info    = Color(0xFF4A90D9);
  static const warning = Color(0xFFF39C12);
  static const gmaps   = Color(0xFF4285F4);
  static const chat    = Color(0xFF6366F1);
}

class TK {
  final bool isDark;
  const TK(this.isDark);
  Color get bg      => isDark ? _Dark.bg      : _Light.bg;
  Color get surface => isDark ? _Dark.surface : _Light.surface;
  Color get card    => isDark ? _Dark.card    : _Light.card;
  Color get border  => isDark ? _Dark.border  : _Light.border;
  Color get text    => isDark ? _Dark.text    : _Light.text;
  Color get muted   => isDark ? _Dark.muted   : _Light.muted;
  Color get shadow  => isDark ? _Dark.shadow  : _Light.shadow;
}

// ─────────────────────────────────────────────
// GoogleMapsService
// ─────────────────────────────────────────────
class GoogleMapsService {
  static Future<bool> openWithAddress(
      String address, {double? fromLat, double? fromLng}) async {
    final dest   = Uri.encodeComponent(address);
    final origin = (fromLat != null && fromLng != null)
        ? '&origin=$fromLat,$fromLng'
        : '';
    final mapsApp = Uri.parse('google.navigation:q=$dest&mode=d');
    final mapsWeb = Uri.parse(
      'https://www.google.com/maps/dir/?api=1'
      '&destination=$dest&travelmode=driving$origin',
    );
    if (await canLaunchUrl(mapsApp)) {
      await launchUrl(mapsApp, mode: LaunchMode.externalApplication);
      return true;
    }
    await launchUrl(mapsWeb, mode: LaunchMode.externalApplication);
    return true;
  }

  static Future<bool> openWithCoords(
      double lat, double lng, {double? fromLat, double? fromLng}) async {
    final origin = (fromLat != null && fromLng != null)
        ? '&origin=$fromLat,$fromLng'
        : '';
    final mapsApp = Uri.parse('google.navigation:q=$lat,$lng&mode=d');
    final mapsWeb = Uri.parse(
      'https://www.google.com/maps/dir/?api=1'
      '&destination=$lat,$lng&travelmode=driving$origin',
    );
    if (await canLaunchUrl(mapsApp)) {
      await launchUrl(mapsApp, mode: LaunchMode.externalApplication);
      return true;
    }
    await launchUrl(mapsWeb, mode: LaunchMode.externalApplication);
    return true;
  }
}

// ─────────────────────────────────────────────
// HomeScreen
// ─────────────────────────────────────────────
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int    _currentIndex         = 0;
  Map<String, dynamic>? _profil;
  List<dynamic> _mesCommandes      = [];
  List<dynamic> _commandesAnnulees = [];
  bool   _loading  = false;
  bool   _tracking = false;
  bool   _isDark   = true;
  String _username = '';

  // Badge non-lus chat
  int    _nonLusChat = 0;
  Timer? _nonLusTimer;

  TK get tk => TK(_isDark);

  @override
  void initState() {
    super.initState();
    _loadTheme();
    _loadData();
    _startGpsAuto();
    _startNonLusPolling();
  }

  @override
  void dispose() {
    LocationService.stopTracking();
    _nonLusTimer?.cancel();
    super.dispose();
  }

  void _startNonLusPolling() {
    _fetchNonLus();
    _nonLusTimer = Timer.periodic(const Duration(seconds: 5), (_) => _fetchNonLus());
  }

  Future<void> _fetchNonLus() async {
    try {
      final data = await ApiService.get('/chat/non-lus/');
      if (mounted && data != null) {
        setState(() => _nonLusChat = data['non_lus'] ?? 0);
      }
    } catch (_) {}
  }

  Future<void> _loadTheme() async {
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getString('delivtrack_theme');
    setState(() => _isDark = (saved == null) ? true : saved == 'dark');
  }

  Future<void> _toggleTheme() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() => _isDark = !_isDark);
    await prefs.setString('delivtrack_theme', _isDark ? 'dark' : 'light');
  }

  Future<void> _startGpsAuto() async {
    await LocationService.startTracking();
    setState(() => _tracking = true);
  }

  Future<void> _loadData() async {
    setState(() => _loading = true);
    final prefs = await SharedPreferences.getInstance();
    _username   = prefs.getString('username') ?? '';
    final profil    = await ApiService.getMonProfil();
    final commandes = await ApiService.getMesCommandes();
    final annulees  = await ApiService.getCommandesAnnulees();
    setState(() {
      _profil            = profil;
      _mesCommandes      = commandes;
      _commandesAnnulees = annulees;
      _loading           = false;
    });
  }

  Future<void> _toggleDisponibilite() async {
    final ok = await ApiService.changerDisponibilite();
    if (ok) { await _loadData(); _showSnack('Disponibilité mise à jour !', DT.teal); }
  }

  Future<void> _marquerLivre(int commandeId) async {
    final ok = await ApiService.changerStatut(commandeId, 'livre');
    if (ok) { await _loadData(); _showSnack('✅ Commande marquée comme livrée !', DT.success); }
  }

  Future<void> _naviguerGoogleMaps(Map<String, dynamic> commande) async {
    final destLat = commande['latitude_livraison'];
    final destLng = commande['longitude_livraison'];
    final adresse = commande['adresse_livraison'] as String? ?? '';
    final livreurPos = await LocationService.getCurrentPosition();
    bool ok = false;
    if (destLat != null && destLng != null) {
      ok = await GoogleMapsService.openWithCoords(
        double.parse(destLat.toString()),
        double.parse(destLng.toString()),
        fromLat: livreurPos?.latitude,
        fromLng: livreurPos?.longitude,
      );
    }
    if (!ok && adresse.isNotEmpty) {
      ok = await GoogleMapsService.openWithAddress(adresse,
        fromLat: livreurPos?.latitude, fromLng: livreurPos?.longitude);
    }
    if (!ok) _showSnack('❌ Impossible d\'ouvrir Google Maps.', DT.danger);
  }

  void _showSnack(String msg, Color color) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      content: Text(msg, style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
      backgroundColor: color.withOpacity(0.92),
      behavior: SnackBarBehavior.floating,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      margin: const EdgeInsets.all(16),
    ));
  }

  Future<void> _logout() async {
    await LocationService.stopTracking();
    _nonLusTimer?.cancel();
    await ApiService.logout();
    if (!mounted) return;
    Navigator.pushReplacement(context, MaterialPageRoute(builder: (_) => const LoginScreen()));
  }

  void _showModifierProfilModal() {
    final nomCtrl    = TextEditingController(text: _profil?['nom']       ?? '');
    final prenomCtrl = TextEditingController(text: _profil?['prenom']    ?? '');
    final telCtrl    = TextEditingController(text: _profil?['telephone'] ?? '');
    final passCtrl   = TextEditingController();
    bool loading     = false;

    showModalBottomSheet(
      context: context, isScrollControlled: true,
      backgroundColor: tk.card,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.only(left:20,right:20,top:20,bottom:MediaQuery.of(ctx).viewInsets.bottom+20),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Center(child: Container(width:40,height:4,decoration:BoxDecoration(color:tk.border,borderRadius:BorderRadius.circular(2)))),
            const SizedBox(height:16),
            Row(children: [
              Text('✏️ Modifier le profil', style:TextStyle(fontSize:17,fontWeight:FontWeight.bold,color:tk.text)),
              const Spacer(),
              IconButton(icon:Icon(Icons.close,color:tk.muted),onPressed:()=>Navigator.pop(ctx)),
            ]),
            Divider(color:tk.border),
            const SizedBox(height:8),
            _DarkField(controller:nomCtrl,    label:'Nom',       icon:Icons.person,   tk:tk),
            const SizedBox(height:10),
            _DarkField(controller:prenomCtrl, label:'Prénom',    icon:Icons.person_2, tk:tk),
            const SizedBox(height:10),
            _DarkField(controller:telCtrl,    label:'Téléphone', icon:Icons.phone,    keyboardType:TextInputType.phone, tk:tk),
            const SizedBox(height:10),
            _DarkField(controller:passCtrl,   label:'Nouveau mot de passe (optionnel)', icon:Icons.lock, obscure:true, tk:tk),
            const SizedBox(height:20),
            SizedBox(width:double.infinity,height:48,child:ElevatedButton(
              onPressed: loading ? null : () async {
                setModalState(()=>loading=true);
                final result = await ApiService.modifierProfil(
                  nom:nomCtrl.text.trim(), prenom:prenomCtrl.text.trim(),
                  telephone:telCtrl.text.trim(),
                  password:passCtrl.text.trim().isEmpty ? null : passCtrl.text.trim(),
                );
                setModalState(()=>loading=false);
                if (result['success']) {
                  Navigator.pop(ctx); await _loadData(); _showSnack('✅ Profil mis à jour !', DT.success);
                } else { _showSnack('❌ ${result['error']}', DT.danger); }
              },
              style:ElevatedButton.styleFrom(backgroundColor:DT.teal,shape:RoundedRectangleBorder(borderRadius:BorderRadius.circular(10))),
              child: loading
                ? const SizedBox(width:20,height:20,child:CircularProgressIndicator(color:Colors.white,strokeWidth:2))
                : const Text('Enregistrer',style:TextStyle(color:Colors.white,fontWeight:FontWeight.bold,fontSize:15)),
            )),
          ]),
        ),
      ),
    );
  }

  // ─────────────────────────────────────────────
  // Dashboard
  // ─────────────────────────────────────────────
  Widget _buildDashboard() {
    final disponible = _profil?['disponibilite'] ?? false;
    final enCours    = _mesCommandes.where((c) => c['statut'] == 'en_cours').length;
    final livrees    = _mesCommandes.where((c) => c['statut'] == 'livre').length;

    return RefreshIndicator(
      onRefresh: _loadData, color: DT.teal, backgroundColor: tk.card,
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            _Avatar(label: _username.isNotEmpty ? _username[0].toUpperCase() : 'L', color: DT.teal),
            const SizedBox(width: 12),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('Bonjour, $_username 👋', style: TextStyle(fontWeight:FontWeight.bold,fontSize:17,color:tk.text)),
              Text('${_profil?['prenom']??''} ${_profil?['nom']??''}', style:TextStyle(color:tk.muted,fontSize:13)),
            ])),
            IconButton(icon:Icon(Icons.refresh_rounded,color:tk.muted), onPressed:_loadData),
          ]),
          const SizedBox(height: 18),
          _GlowCard(color: DT.teal, tk: tk, child: Row(children: [
            Container(width:40,height:40,decoration:BoxDecoration(color:DT.teal.withOpacity(0.15),borderRadius:BorderRadius.circular(10)),
              child:const Icon(Icons.gps_fixed_rounded,color:DT.teal,size:22)),
            const SizedBox(width:12),
            Expanded(child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
              const Text('Tracking GPS Actif',style:TextStyle(color:DT.teal,fontWeight:FontWeight.bold,fontSize:14)),
              Text('Position envoyée en temps réel',style:TextStyle(color:tk.muted,fontSize:12)),
            ])),
            Container(
              padding:const EdgeInsets.symmetric(horizontal:10,vertical:5),
              decoration:BoxDecoration(color:DT.teal.withOpacity(0.15),borderRadius:BorderRadius.circular(20),
                border:Border.all(color:DT.teal.withOpacity(0.3))),
              child:Row(mainAxisSize:MainAxisSize.min,children:[
                Container(width:6,height:6,decoration:const BoxDecoration(color:DT.teal,shape:BoxShape.circle)),
                const SizedBox(width:5),
                const Text('EN DIRECT',style:TextStyle(color:DT.teal,fontSize:10,fontWeight:FontWeight.bold)),
              ])),
          ])),
          const SizedBox(height: 12),
          _GlowCard(color: disponible ? DT.success : DT.danger, tk: tk,
            child: Row(children: [
              Text(disponible ? '🟢' : '🔴', style: const TextStyle(fontSize: 24)),
              const SizedBox(width: 12),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(disponible ? 'Disponible' : 'Indisponible',
                  style: TextStyle(fontWeight:FontWeight.bold,fontSize:14,color:disponible?DT.success:DT.danger)),
                Text('Appuyez pour changer', style: TextStyle(fontSize:12,color:tk.muted)),
              ])),
              ElevatedButton(
                onPressed: _toggleDisponibilite,
                style: ElevatedButton.styleFrom(
                  backgroundColor: disponible ? DT.danger : DT.success,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                  padding: const EdgeInsets.symmetric(horizontal:14,vertical:8)),
                child: Text(disponible ? 'Indispo' : 'Disponible',
                  style: const TextStyle(color:Colors.white,fontSize:12,fontWeight:FontWeight.bold)),
              ),
            ])),
          const SizedBox(height: 18),
          Row(children: [
            _StatCard(label:'En cours', value:enCours.toString(),                   color:DT.info,    tk:tk),
            const SizedBox(width:10),
            _StatCard(label:'Livrées',  value:livrees.toString(),                   color:DT.success, tk:tk),
            const SizedBox(width:10),
            _StatCard(label:'Annulées', value:_commandesAnnulees.length.toString(), color:DT.danger,  tk:tk),
          ]),
          const SizedBox(height: 20),
          Text('Mes livraisons en cours', style:TextStyle(fontWeight:FontWeight.bold,fontSize:15,color:tk.text)),
          const SizedBox(height: 10),
          if (_loading)
            const Center(child: CircularProgressIndicator(color: DT.teal))
          else if (_mesCommandes.where((c) => c['statut'] == 'en_cours').isEmpty)
            _EmptyState(icon:'📦', text:'Aucune livraison en cours', tk:tk)
          else
            ..._mesCommandes
              .where((c) => c['statut'] == 'en_cours')
              .map((cmd) => _CommandeCard(
                commande: cmd,
                onLivre: () => _marquerLivre(cmd['id']),
                onMaps:  () => _naviguerGoogleMaps(cmd),
                tk: tk,
              )),
          const SizedBox(height: 20),
        ]),
      ),
    );
  }

  Widget _buildCommandesAnnulees() => RefreshIndicator(
    onRefresh: _loadData, color: DT.danger, backgroundColor: tk.card,
    child: _commandesAnnulees.isEmpty
      ? Center(child: _EmptyState(icon:'✅', text:'Aucune commande annulée', tk:tk))
      : ListView.builder(
          padding: const EdgeInsets.all(16),
          itemCount: _commandesAnnulees.length,
          itemBuilder: (_, i) => _CommandeAnnuleeCard(commande:_commandesAnnulees[i], tk:tk)),
  );

  Widget _buildProfil() {
    final vehicule = _profil?['vehicule_detail'];
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(children: [
        const SizedBox(height: 8),
        Container(
          width: double.infinity, padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(color:tk.card,borderRadius:BorderRadius.circular(16),
            border:Border.all(color:tk.border),boxShadow:[BoxShadow(color:tk.shadow,blurRadius:8)]),
          child: Column(children: [
            _Avatar(label:_username.isNotEmpty?_username[0].toUpperCase():'L', color:DT.teal, size:56),
            const SizedBox(height:12),
            Text('${_profil?['prenom']??''} ${_profil?['nom']??''}',
              style:TextStyle(fontSize:20,fontWeight:FontWeight.bold,color:tk.text)),
            const SizedBox(height:4),
            Text('@$_username', style:TextStyle(color:tk.muted,fontSize:13)),
            const SizedBox(height:10),
            Container(
              padding:const EdgeInsets.symmetric(horizontal:12,vertical:5),
              decoration:BoxDecoration(color:DT.teal.withOpacity(0.15),borderRadius:BorderRadius.circular(20),
                border:Border.all(color:DT.teal.withOpacity(0.3))),
              child:const Text('🛵 Livreur',style:TextStyle(color:DT.teal,fontSize:12,fontWeight:FontWeight.bold))),
          ]),
        ),
        const SizedBox(height:16),
        Container(
          width:double.infinity,padding:const EdgeInsets.symmetric(horizontal:16,vertical:12),
          decoration:BoxDecoration(color:tk.card,borderRadius:BorderRadius.circular(14),
            border:Border.all(color:tk.border),boxShadow:[BoxShadow(color:tk.shadow,blurRadius:8)]),
          child:Row(children:[
            Container(width:36,height:36,decoration:BoxDecoration(color:DT.gold.withOpacity(0.15),borderRadius:BorderRadius.circular(9)),
              child:Icon(_isDark?Icons.wb_sunny_rounded:Icons.nightlight_round,color:DT.gold,size:18)),
            const SizedBox(width:12),
            Expanded(child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
              Text('Thème',style:TextStyle(color:tk.muted,fontSize:10)),
              Text(_isDark?'Mode sombre':'Mode clair',style:TextStyle(fontWeight:FontWeight.w600,fontSize:14,color:tk.text)),
            ])),
            Switch(value:_isDark,onChanged:(_)=>_toggleTheme(),
              activeColor:DT.gold,activeTrackColor:DT.gold.withOpacity(0.3),
              inactiveThumbColor:tk.muted,inactiveTrackColor:tk.border),
          ]),
        ),
        const SizedBox(height:16),
        _SectionHeader(title:'👤 Informations personnelles', tk:tk),
        const SizedBox(height:8),
        _InfoTile(icon:Icons.person_rounded,         label:'Nom',       value:_profil?['nom']??'—',       tk:tk),
        _InfoTile(icon:Icons.person_2_rounded,       label:'Prénom',    value:_profil?['prenom']??'—',    tk:tk),
        _InfoTile(icon:Icons.phone_rounded,          label:'Téléphone', value:_profil?['telephone']??'—', tk:tk),
        _InfoTile(icon:Icons.account_circle_rounded, label:'Username',  value:_username,                  tk:tk),
        const SizedBox(height:16),
        _SectionHeader(title:'🚗 Mon véhicule', tk:tk),
        const SizedBox(height:8),
        vehicule != null
        ? Container(
            width:double.infinity, padding:const EdgeInsets.all(16),
            decoration:BoxDecoration(color:tk.card,borderRadius:BorderRadius.circular(14),
              border:Border.all(color:tk.border),boxShadow:[BoxShadow(color:tk.shadow,blurRadius:8)]),
            child:Column(children:[
              const Text('🚗',style:TextStyle(fontSize:40)),
              const SizedBox(height:8),
              Text('${vehicule['marque']} ${vehicule['modele']}',
                style:TextStyle(fontWeight:FontWeight.bold,fontSize:17,color:tk.text)),
              const SizedBox(height:12),
              _VehiculeRow(label:'Immatriculation', value:vehicule['immatriculation']??'—', tk:tk),
              _VehiculeRow(label:'Type',            value:vehicule['type_display']??'—',    tk:tk),
              _VehiculeRow(label:'Capacité',        value:'${vehicule['capacite']} kg',     tk:tk),
            ]))
        : Container(
            width:double.infinity, padding:const EdgeInsets.all(24),
            decoration:BoxDecoration(color:tk.card,borderRadius:BorderRadius.circular(14),
              border:Border.all(color:tk.border)),
            child:Column(children:[
              const Text('🚫',style:TextStyle(fontSize:36)),
              const SizedBox(height:8),
              Text('Aucun véhicule assigné',style:TextStyle(color:tk.muted,fontSize:14)),
            ])),
        const SizedBox(height:16),
        _SectionHeader(title:'📦 Mes statistiques', tk:tk),
        const SizedBox(height:8),
        Row(children:[
          _StatCard(label:'Total',    value:_mesCommandes.length.toString(), color:DT.accent, tk:tk),
          const SizedBox(width:10),
          _StatCard(label:'En cours',
            value:_mesCommandes.where((c)=>c['statut']=='en_cours').length.toString(),
            color:DT.info, tk:tk),
          const SizedBox(width:10),
          _StatCard(label:'Livrées',
            value:_mesCommandes.where((c)=>c['statut']=='livre').length.toString(),
            color:DT.success, tk:tk),
        ]),
        const SizedBox(height:20),
        _ActionButton(label:'✏️ Modifier le profil', color:DT.teal,   onPressed:_showModifierProfilModal),
        const SizedBox(height:10),
        _ActionButton(label:'🔓 Déconnexion',        color:DT.danger, onPressed:_logout),
        const SizedBox(height: 20),
      ]),
    );
  }

  // ─────────────────────────────────────────────
  // Build principal
  // ─────────────────────────────────────────────
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: tk.bg,
      appBar: AppBar(
        backgroundColor: tk.surface, elevation: 0,
        bottom: PreferredSize(preferredSize:const Size.fromHeight(1),
          child:Container(height:1,color:tk.border)),
        title: Row(children: [
          Container(width:30,height:30,
            decoration:BoxDecoration(
              gradient:const LinearGradient(colors:[DT.accent,DT.gold],begin:Alignment.topLeft,end:Alignment.bottomRight),
              borderRadius:BorderRadius.circular(8)),
            child:const Center(child:Text('🚚',style:TextStyle(fontSize:16)))),
          const SizedBox(width:10),
          Text('DelivTrack',style:TextStyle(color:tk.text,fontWeight:FontWeight.bold,fontSize:16,fontFamily:'monospace')),
          const Spacer(),
          if (_tracking) ...[
            Container(
              padding:const EdgeInsets.symmetric(horizontal:10,vertical:5),
              decoration:BoxDecoration(color:DT.teal.withOpacity(0.15),borderRadius:BorderRadius.circular(20),
                border:Border.all(color:DT.teal.withOpacity(0.3))),
              child:Row(mainAxisSize:MainAxisSize.min,children:[
                Container(width:6,height:6,decoration:const BoxDecoration(color:DT.teal,shape:BoxShape.circle)),
                const SizedBox(width:5),
                const Text('GPS',style:TextStyle(color:DT.teal,fontSize:11,fontWeight:FontWeight.bold)),
              ])),
            const SizedBox(width:8),
          ],
          GestureDetector(
            onTap: _toggleTheme,
            child: Container(width:34,height:34,
              decoration:BoxDecoration(color:tk.card,borderRadius:BorderRadius.circular(9),border:Border.all(color:tk.border)),
              child:Icon(_isDark?Icons.wb_sunny_rounded:Icons.nightlight_round,color:DT.gold,size:17))),
        ]),
      ),

      // ✅ 4 pages : Dashboard | Chat | Annulées | Profil
      body: IndexedStack(
        index: _currentIndex,
        children: [
          _buildDashboard(),
          ChatScreen(isDark: _isDark),   // ✅ 2ème onglet chat
          _buildCommandesAnnulees(),
          _buildProfil(),
        ],
      ),

      // ✅ BottomNavigationBar avec badge sur l'onglet Messages
      bottomNavigationBar: Container(
        decoration: BoxDecoration(color:tk.surface,border:Border(top:BorderSide(color:tk.border))),
        child: BottomNavigationBar(
          currentIndex: _currentIndex,
          onTap: (i) {
            setState(() => _currentIndex = i);
            // Rafraîchir le badge quand on quitte l'onglet chat
            if (i != 1) _fetchNonLus();
          },
          backgroundColor: Colors.transparent, elevation: 0,
          selectedItemColor: DT.teal, unselectedItemColor: tk.muted,
          selectedLabelStyle: const TextStyle(fontWeight:FontWeight.bold,fontSize:11),
          unselectedLabelStyle: const TextStyle(fontSize:11),
          type: BottomNavigationBarType.fixed,
          items: [
            const BottomNavigationBarItem(
              icon: Icon(Icons.dashboard_rounded),
              label: 'Tableau de bord',
            ),
            // ✅ Onglet Messages avec badge non-lus
            BottomNavigationBarItem(
              label: 'Messages',
              icon: Stack(
                clipBehavior: Clip.none,
                children: [
                  const Icon(Icons.chat_bubble_rounded),
                  if (_nonLusChat > 0)
                    Positioned(
                      top: -4, right: -6,
                      child: Container(
                        padding: const EdgeInsets.all(3),
                        decoration: const BoxDecoration(
                          color: Color(0xFFEF4444),
                          shape: BoxShape.circle,
                        ),
                        constraints: const BoxConstraints(minWidth: 16, minHeight: 16),
                        child: Text(
                          _nonLusChat > 99 ? '99+' : '$_nonLusChat',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 8,
                            fontWeight: FontWeight.bold,
                          ),
                          textAlign: TextAlign.center,
                        ),
                      ),
                    ),
                ],
              ),
            ),
            const BottomNavigationBarItem(
              icon: Icon(Icons.cancel_outlined),
              label: 'Annulées',
            ),
            const BottomNavigationBarItem(
              icon: Icon(Icons.person_rounded),
              label: 'Profil',
            ),
          ],
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────
// Widgets réutilisables
// ─────────────────────────────────────────────

class _Avatar extends StatelessWidget {
  final String label; final Color color; final double size;
  const _Avatar({required this.label, required this.color, this.size=42});
  @override
  Widget build(BuildContext context) => Container(
    width:size, height:size,
    decoration:BoxDecoration(color:color.withOpacity(0.15),shape:BoxShape.circle,
      border:Border.all(color:color.withOpacity(0.4),width:1.5)),
    child:Center(child:Text(label,style:TextStyle(color:color,fontWeight:FontWeight.bold,fontSize:size*0.38))),
  );
}

class _StatCard extends StatelessWidget {
  final String label, value; final Color color; final TK tk;
  const _StatCard({required this.label,required this.value,required this.color,required this.tk});
  @override
  Widget build(BuildContext context) => Expanded(
    child:Container(padding:const EdgeInsets.all(14),
      decoration:BoxDecoration(color:tk.card,borderRadius:BorderRadius.circular(12),
        border:Border.all(color:tk.border),boxShadow:[BoxShadow(color:tk.shadow,blurRadius:6)]),
      child:Column(children:[
        Text(value,style:TextStyle(fontSize:22,fontWeight:FontWeight.bold,color:color,fontFamily:'monospace')),
        const SizedBox(height:4),
        Text(label,style:TextStyle(fontSize:11,color:tk.muted)),
      ])),
  );
}

class _GlowCard extends StatelessWidget {
  final Widget child; final Color color; final TK tk;
  const _GlowCard({required this.child,required this.color,required this.tk});
  @override
  Widget build(BuildContext context) => Container(
    width:double.infinity, padding:const EdgeInsets.all(16),
    decoration:BoxDecoration(color:tk.card,borderRadius:BorderRadius.circular(14),
      border:Border.all(color:color.withOpacity(0.3)),
      boxShadow:[BoxShadow(color:color.withOpacity(0.08),blurRadius:12)]),
    child:child,
  );
}

class _SectionHeader extends StatelessWidget {
  final String title; final TK tk;
  const _SectionHeader({required this.title,required this.tk});
  @override
  Widget build(BuildContext context) => Align(alignment:Alignment.centerLeft,
    child:Text(title,style:TextStyle(fontWeight:FontWeight.bold,fontSize:14,color:tk.text)));
}

class _InfoTile extends StatelessWidget {
  final IconData icon; final String label, value; final TK tk;
  const _InfoTile({required this.icon,required this.label,required this.value,required this.tk});
  @override
  Widget build(BuildContext context) => Container(
    width:double.infinity, margin:const EdgeInsets.only(bottom:8), padding:const EdgeInsets.all(14),
    decoration:BoxDecoration(color:tk.card,borderRadius:BorderRadius.circular(12),
      border:Border.all(color:tk.border),boxShadow:[BoxShadow(color:tk.shadow,blurRadius:6)]),
    child:Row(children:[
      Container(width:36,height:36,decoration:BoxDecoration(color:DT.teal.withOpacity(0.12),borderRadius:BorderRadius.circular(9)),
        child:Icon(icon,color:DT.teal,size:18)),
      const SizedBox(width:12),
      Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Text(label,style:TextStyle(color:tk.muted,fontSize:10)),
        Text(value,style:TextStyle(fontWeight:FontWeight.w600,fontSize:14,color:tk.text)),
      ]),
    ]),
  );
}

class _VehiculeRow extends StatelessWidget {
  final String label, value; final TK tk;
  const _VehiculeRow({required this.label,required this.value,required this.tk});
  @override
  Widget build(BuildContext context) => Padding(padding:const EdgeInsets.symmetric(vertical:4),
    child:Row(children:[
      SizedBox(width:130,child:Text(label,style:TextStyle(color:tk.muted,fontSize:12))),
      Expanded(child:Text(value,style:TextStyle(fontWeight:FontWeight.w600,fontSize:13,color:tk.text))),
    ]));
}

class _CommandeCard extends StatelessWidget {
  final Map<String, dynamic> commande;
  final VoidCallback onLivre;
  final VoidCallback onMaps;
  final TK tk;
  const _CommandeCard({required this.commande,required this.onLivre,required this.onMaps,required this.tk});

  @override
  Widget build(BuildContext context) {
    final adresse = commande['adresse_livraison'] as String? ?? '';
    final hasNav  = adresse.isNotEmpty ||
        (commande['latitude_livraison'] != null && commande['longitude_livraison'] != null);

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(color:tk.card,borderRadius:BorderRadius.circular(14),
        border:Border.all(color:tk.border),boxShadow:[BoxShadow(color:tk.shadow,blurRadius:8)]),
      child: Column(children: [
        Container(height:2,decoration:const BoxDecoration(
          gradient:LinearGradient(colors:[DT.info,DT.teal]),
          borderRadius:BorderRadius.vertical(top:Radius.circular(14)))),
        Padding(padding:const EdgeInsets.all(16),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
          Row(children:[
            Text('Commande #${commande['id']}',
              style:TextStyle(fontWeight:FontWeight.bold,fontSize:14,color:tk.text,fontFamily:'monospace')),
            const Spacer(),
            _StatusChip(label:'En cours',color:DT.info),
          ]),
          const SizedBox(height:10),
          _CmdRow(label:'Client',  value:commande['client_nom']??'—', tk:tk),
          _CmdRow(label:'Adresse', value:adresse.isNotEmpty?adresse:'—', tk:tk),
          _CmdRow(label:'Prix',    value:'${commande['prix_total']} MAD', valueColor:DT.gold, tk:tk),
          const SizedBox(height:14),
          Row(children:[
            Expanded(child:OutlinedButton(
              onPressed: hasNav ? onMaps : null,
              style:OutlinedButton.styleFrom(
                foregroundColor:DT.gmaps,
                side:BorderSide(color:hasNav?DT.gmaps.withOpacity(0.7):tk.border,width:1.5),
                backgroundColor:hasNav?DT.gmaps.withOpacity(0.08):Colors.transparent,
                padding:const EdgeInsets.symmetric(vertical:11),
                shape:RoundedRectangleBorder(borderRadius:BorderRadius.circular(9))),
              child:Row(mainAxisAlignment:MainAxisAlignment.center,children:[
                Icon(Icons.map_rounded, color:hasNav?DT.gmaps:tk.muted, size:18),
                const SizedBox(width:7),
                Text('Maps',style:TextStyle(fontWeight:FontWeight.bold,fontSize:13,color:hasNav?DT.gmaps:tk.muted)),
              ]),
            )),
            const SizedBox(width:10),
            Expanded(flex:2,child:ElevatedButton.icon(
              onPressed: onLivre,
              icon:const Icon(Icons.check_circle_rounded,color:Colors.white,size:17),
              label:const Text('Marquer livré',style:TextStyle(color:Colors.white,fontWeight:FontWeight.bold,fontSize:13)),
              style:ElevatedButton.styleFrom(backgroundColor:DT.success,elevation:0,
                padding:const EdgeInsets.symmetric(vertical:11),
                shape:RoundedRectangleBorder(borderRadius:BorderRadius.circular(9))),
            )),
          ]),
        ])),
      ]),
    );
  }
}

class _CommandeAnnuleeCard extends StatelessWidget {
  final Map<String, dynamic> commande; final TK tk;
  const _CommandeAnnuleeCard({required this.commande,required this.tk});
  @override
  Widget build(BuildContext context) => Container(
    margin:const EdgeInsets.only(bottom:12),
    decoration:BoxDecoration(color:tk.card,borderRadius:BorderRadius.circular(14),
      border:Border.all(color:DT.danger.withOpacity(0.3)),boxShadow:[BoxShadow(color:tk.shadow,blurRadius:8)]),
    child:Column(children:[
      Container(height:2,decoration:const BoxDecoration(color:DT.danger,
        borderRadius:BorderRadius.vertical(top:Radius.circular(14)))),
      Padding(padding:const EdgeInsets.all(16),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Row(children:[
          Text('Commande #${commande['id']}',
            style:TextStyle(fontWeight:FontWeight.bold,fontSize:14,color:tk.text,fontFamily:'monospace')),
          const Spacer(),
          _StatusChip(label:'Annulée',color:DT.danger),
        ]),
        const SizedBox(height:10),
        _CmdRow(label:'Client',  value:commande['client_nom']??'—',        tk:tk),
        _CmdRow(label:'Adresse', value:commande['adresse_livraison']??'—', tk:tk),
        _CmdRow(label:'Prix',    value:'${commande['prix_total']} MAD',     valueColor:DT.gold, tk:tk),
      ])),
    ]),
  );
}

class _StatusChip extends StatelessWidget {
  final String label; final Color color;
  const _StatusChip({required this.label,required this.color});
  @override
  Widget build(BuildContext context) => Container(
    padding:const EdgeInsets.symmetric(horizontal:10,vertical:4),
    decoration:BoxDecoration(color:color.withOpacity(0.15),borderRadius:BorderRadius.circular(20),
      border:Border.all(color:color.withOpacity(0.3))),
    child:Row(mainAxisSize:MainAxisSize.min,children:[
      Container(width:5,height:5,decoration:BoxDecoration(color:color,shape:BoxShape.circle)),
      const SizedBox(width:5),
      Text(label,style:TextStyle(color:color,fontSize:11,fontWeight:FontWeight.bold)),
    ]),
  );
}

class _CmdRow extends StatelessWidget {
  final String label, value; final Color? valueColor; final TK tk;
  const _CmdRow({required this.label,required this.value,this.valueColor,required this.tk});
  @override
  Widget build(BuildContext context) => Padding(padding:const EdgeInsets.only(bottom:5),
    child:Row(children:[
      SizedBox(width:70,child:Text(label,style:TextStyle(color:tk.muted,fontSize:12))),
      Expanded(child:Text(value,style:TextStyle(fontWeight:FontWeight.w500,fontSize:13,color:valueColor??tk.text))),
    ]));
}

class _EmptyState extends StatelessWidget {
  final String icon, text; final TK tk;
  const _EmptyState({required this.icon,required this.text,required this.tk});
  @override
  Widget build(BuildContext context) => Center(child:Padding(padding:const EdgeInsets.symmetric(vertical:48),
    child:Column(mainAxisAlignment:MainAxisAlignment.center,children:[
      Text(icon,style:const TextStyle(fontSize:48)),
      const SizedBox(height:12),
      Text(text,style:TextStyle(color:tk.muted,fontSize:14)),
    ])));
}

class _ActionButton extends StatelessWidget {
  final String label; final Color color; final VoidCallback onPressed;
  const _ActionButton({required this.label,required this.color,required this.onPressed});
  @override
  Widget build(BuildContext context) => SizedBox(width:double.infinity,height:48,
    child:ElevatedButton(onPressed:onPressed,
      style:ElevatedButton.styleFrom(backgroundColor:color,elevation:0,
        shape:RoundedRectangleBorder(borderRadius:BorderRadius.circular(10))),
      child:Text(label,style:const TextStyle(color:Colors.white,fontWeight:FontWeight.bold,fontSize:15))));
}

class _DarkField extends StatelessWidget {
  final TextEditingController controller;
  final String label; final IconData icon;
  final bool obscure; final TextInputType keyboardType; final TK tk;
  const _DarkField({required this.controller,required this.label,required this.icon,required this.tk,
    this.obscure=false,this.keyboardType=TextInputType.text});
  @override
  Widget build(BuildContext context) => TextField(
    controller:controller, obscureText:obscure, keyboardType:keyboardType,
    style:TextStyle(color:tk.text,fontSize:14),
    decoration:InputDecoration(labelText:label,labelStyle:TextStyle(color:tk.muted,fontSize:13),
      prefixIcon:Icon(icon,color:DT.teal,size:20),
      filled:true, fillColor:tk.surface,
      enabledBorder:OutlineInputBorder(borderRadius:BorderRadius.circular(10),borderSide:BorderSide(color:tk.border)),
      focusedBorder:OutlineInputBorder(borderRadius:BorderRadius.circular(10),borderSide:const BorderSide(color:DT.teal,width:1.5))),
  );
}