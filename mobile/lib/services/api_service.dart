import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

// ✅ Web Chrome → localhost:8000
const String BASE_URL = 'http://localhost:8000/api';

class ApiService {

  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('access_token');
  }

  static Future<Map<String, String>> getHeaders() async {
    final token = await getToken();
    return {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer $token',
    };
  }

  static Future<Map<String, dynamic>> login(String username, String password) async {
    try {
      final response = await http.post(
        Uri.parse('$BASE_URL/login/'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'username': username, 'password': password}),
      );
      final data = jsonDecode(response.body);
      if (response.statusCode == 200) {
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('access_token', data['access']);
        await prefs.setString('refresh_token', data['refresh']);
        await prefs.setString('username', username);
        return {'success': true, 'data': data};
      } else {
        return {'success': false, 'error': data['detail'] ?? 'Erreur de connexion'};
      }
    } catch (e) {
      return {'success': false, 'error': 'Impossible de contacter le serveur'};
    }
  }

  static Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
  }

  // ✅ endpoint mon-profil
  static Future<Map<String, dynamic>?> getMonProfil() async {
    try {
      final headers = await getHeaders();
      final response = await http.get(
        Uri.parse('$BASE_URL/livreurs/mon-profil/'),
        headers: headers,
      );
      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      }
    } catch (e) {
      print('Erreur profil: $e');
    }
    return null;
  }

  // ✅ Récupérer l'ID du livreur connecté
  static Future<int?> getLivreurId() async {
    final profil = await getMonProfil();
    return profil?['id'];
  }

  static Future<Map<String, dynamic>> modifierProfil({
    String? nom,
    String? prenom,
    String? telephone,
    String? password,
  }) async {
    try {
      final headers = await getHeaders();
      final body = <String, dynamic>{};
      if (nom       != null && nom.isNotEmpty)       body['nom']       = nom;
      if (prenom    != null && prenom.isNotEmpty)    body['prenom']    = prenom;
      if (telephone != null && telephone.isNotEmpty) body['telephone'] = telephone;
      if (password  != null && password.isNotEmpty)  body['password']  = password;

      final response = await http.patch(
        Uri.parse('$BASE_URL/livreurs/modifier-profil/'),
        headers: headers,
        body: jsonEncode(body),
      );
      final data = jsonDecode(response.body);
      if (response.statusCode == 200) {
        return {'success': true, 'message': data['message']};
      }
      return {'success': false, 'error': data['error'] ?? 'Erreur'};
    } catch (e) {
      return {'success': false, 'error': 'Erreur serveur'};
    }
  }

  static Future<bool> updatePosition(double lat, double lng) async {
    try {
      final headers = await getHeaders();
      final response = await http.post(
        Uri.parse('$BASE_URL/livraison/position/update/'),
        headers: headers,
        body: jsonEncode({'latitude': lat, 'longitude': lng}),
      );
      return response.statusCode == 200;
    } catch (e) {
      print('Erreur position: $e');
      return false;
    }
  }

  // ✅ gérer pagination Django REST Framework
  static Future<List<dynamic>> getMesCommandes() async {
    try {
      final headers = await getHeaders();
      final response = await http.get(
        Uri.parse('$BASE_URL/commandes/'),
        headers: headers,
      );
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data is List) return data;
        if (data is Map && data.containsKey('results')) return data['results'];
      }
    } catch (e) {
      print('Erreur commandes: $e');
    }
    return [];
  }

  static Future<List<dynamic>> getCommandesDisponibles() async {
    try {
      final headers = await getHeaders();
      final response = await http.get(
        Uri.parse('$BASE_URL/commandes/disponibles/'),
        headers: headers,
      );
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data is List) return data;
        if (data is Map && data.containsKey('results')) return data['results'];
      }
    } catch (e) {
      print('Erreur disponibles: $e');
    }
    return [];
  }

  static Future<List<dynamic>> getCommandesAnnulees() async {
    try {
      final headers = await getHeaders();
      final response = await http.get(
        Uri.parse('$BASE_URL/commandes/annulees/'),
        headers: headers,
      );
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data is List) return data;
        if (data is Map && data.containsKey('results')) return data['results'];
      }
    } catch (e) {
      print('Erreur annulees: $e');
    }
    return [];
  }

  static Future<bool> changerStatut(int commandeId, String statut) async {
    try {
      final headers = await getHeaders();
      final response = await http.patch(
        Uri.parse('$BASE_URL/commandes/$commandeId/statut/'),
        headers: headers,
        body: jsonEncode({'statut': statut}),
      );
      return response.statusCode == 200;
    } catch (e) {
      print('Erreur statut: $e');
      return false;
    }
  }

  // ✅ FIX : URL correcte sans ID — le backend identifie le livreur via JWT
  static Future<bool> changerDisponibilite() async {
    try {
      final headers = await getHeaders();
      final response = await http.patch(
        Uri.parse('$BASE_URL/livreurs/disponibilite/'),
        headers: headers,
      );
      print('✅ Status disponibilite: ${response.statusCode}');
      print('📩 Body: ${response.body}');
      return response.statusCode == 200;
    } catch (e) {
      print('❌ Erreur changerDisponibilite: $e');
      return false;
    }
  }

  // ✅ Méthode générique GET
  static Future<dynamic> get(String endpoint) async {
    try {
      final headers = await getHeaders();
      final response = await http.get(
        Uri.parse('$BASE_URL$endpoint'),
        headers: headers,
      );
      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      }
    } catch (e) {
      print('Erreur GET $endpoint: $e');
    }
    return null;
  }

  // ✅ Récupérer les contacts du chat
  static Future<List<dynamic>> getChatContacts() async {
    try {
      final headers = await getHeaders();
      final response = await http.get(
        Uri.parse('$BASE_URL/chat/contacts/'),
        headers: headers,
      );
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data is List) return data;
        if (data is Map && data.containsKey('results')) return data['results'];
      }
    } catch (e) {
      print('Erreur getChatContacts: $e');
    }
    return [];
  }

  // ✅ Retourne directement un int
  static Future<int> getChatNonLus() async {
    try {
      final headers = await getHeaders();
      final response = await http.get(
        Uri.parse('$BASE_URL/chat/non-lus/'),
        headers: headers,
      );
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return (data['non_lus'] as num?)?.toInt() ?? 0;
      }
    } catch (e) {
      print('Erreur getChatNonLus: $e');
    }
    return 0;
  }

  // ✅ Récupérer les messages d'un contact
  static Future<List<dynamic>> getChatMessages(int contactId) async {
    try {
      final headers = await getHeaders();
      final response = await http.get(
        Uri.parse('$BASE_URL/chat/$contactId/'),
        headers: headers,
      );
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        if (data is List) return data;
        if (data is Map && data.containsKey('results')) return data['results'];
      }
    } catch (e) {
      print('Erreur getChatMessages: $e');
    }
    return [];
  }

  // ✅ Envoyer un message
  static Future<bool> envoyerMessage(int contactId, String texte) async {
    try {
      final headers = await getHeaders();
      final response = await http.post(
        Uri.parse('$BASE_URL/chat/$contactId/'),
        headers: headers,
        body: jsonEncode({'contenu': texte}),
      );
      return response.statusCode == 201;
    } catch (e) {
      print('Erreur envoyerMessage: $e');
      return false;
    }
  }
}