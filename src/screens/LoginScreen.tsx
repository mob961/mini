import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { bridgeApi } from '../services/api';
import { useStore } from '../services/store';

export function LoginScreen() {
  const [restaurantId, setRestaurantId] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const setAuthenticated = useStore((s) => s.setAuthenticated);

  const handleLogin = async () => {
    if (!restaurantId.trim() || !pin.trim()) {
      Alert.alert('Error', 'Please enter Restaurant ID and PIN');
      return;
    }

    setLoading(true);
    try {
      const response = await bridgeApi.auth(restaurantId.trim(), pin.trim(), 'Bridge App');
      await setAuthenticated(response.deviceToken, response.restaurant, response.settings);
    } catch (error: any) {
      const message = error.response?.data?.error || 'Login failed. Check your credentials.';
      Alert.alert('Login Failed', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        <Text style={styles.title}>RestoRank Bridge</Text>
        <Text style={styles.subtitle}>Full POS + Print Bridge</Text>

        <View style={styles.form}>
          <Text style={styles.label}>Restaurant ID</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., familia"
            value={restaurantId}
            onChangeText={setRestaurantId}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.label}>Admin PIN</Text>
          <TextInput
            style={styles.input}
            placeholder="4-digit PIN"
            value={pin}
            onChangeText={setPin}
            keyboardType="numeric"
            secureTextEntry
            maxLength={4}
          />

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Connect</Text>
            )}
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>Powered by RestoRank.ai</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#FF6B6B',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    color: '#666',
    marginBottom: 48,
  },
  form: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    marginBottom: 16,
    backgroundColor: '#fafafa',
  },
  button: {
    backgroundColor: '#FF6B6B',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  footer: {
    textAlign: 'center',
    color: '#999',
    marginTop: 32,
    fontSize: 12,
  },
});
