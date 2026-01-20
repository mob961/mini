import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Linking,
} from 'react-native';
import { useStore } from '../services/store';
import { printToThermal } from '../services/printer';

export function SettingsScreen() {
  const { restaurant, settings, logout, localPrinterConfig, setPrinterConfig, loadPrinterConfig } = useStore();
  const [testing, setTesting] = useState(false);
  
  const getDefaultKitchenIp = () => {
    if (localPrinterConfig?.kitchen?.ip) return localPrinterConfig.kitchen.ip;
    if (settings?.kitchenPrinter) return settings.kitchenPrinter.split(':')[0];
    return '192.168.1.100';
  };
  
  const getDefaultKitchenPort = () => {
    if (localPrinterConfig?.kitchen?.port) return String(localPrinterConfig.kitchen.port);
    if (settings?.kitchenPrinter) return settings.kitchenPrinter.split(':')[1] || '9100';
    return '9100';
  };
  
  const getDefaultFrontIp = () => {
    if (localPrinterConfig?.front?.ip) return localPrinterConfig.front.ip;
    if (settings?.frontPrinter) return settings.frontPrinter.split(':')[0];
    return '192.168.1.100';
  };
  
  const getDefaultFrontPort = () => {
    if (localPrinterConfig?.front?.port) return String(localPrinterConfig.front.port);
    if (settings?.frontPrinter) return settings.frontPrinter.split(':')[1] || '9100';
    return '9100';
  };
  
  const [kitchenPrinterIp, setKitchenPrinterIp] = useState(getDefaultKitchenIp());
  const [kitchenPrinterPort, setKitchenPrinterPort] = useState(getDefaultKitchenPort());
  const [frontPrinterIp, setFrontPrinterIp] = useState(getDefaultFrontIp());
  const [frontPrinterPort, setFrontPrinterPort] = useState(getDefaultFrontPort());

  useEffect(() => {
    loadPrinterConfig();
  }, []);

  useEffect(() => {
    setKitchenPrinterIp(getDefaultKitchenIp());
    setKitchenPrinterPort(getDefaultKitchenPort());
    setFrontPrinterIp(getDefaultFrontIp());
    setFrontPrinterPort(getDefaultFrontPort());
  }, [localPrinterConfig, settings]);

  const saveKitchenConfig = async () => {
    await setPrinterConfig('kitchen', { ip: kitchenPrinterIp, port: parseInt(kitchenPrinterPort) || 9100 });
    Alert.alert('Saved', 'Kitchen printer settings saved');
  };

  const saveFrontConfig = async () => {
    await setPrinterConfig('front', { ip: frontPrinterIp, port: parseInt(frontPrinterPort) || 9100 });
    Alert.alert('Saved', 'Front printer settings saved');
  };

  const handleOpenDrawer = async () => {
    const ip = frontPrinterIp;
    const port = parseInt(frontPrinterPort) || 9100;
    
    setTesting(true);
    try {
      const DRAWER_KICK = '\x1B@\x1Bp\x00\x19\x19';
      const result = await printToThermal(ip, port, DRAWER_KICK);
      
      if (result.success) {
        Alert.alert('Success', 'Cash drawer opened!');
      } else {
        Alert.alert('Error', result.error || 'Failed to open drawer');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to open drawer');
    } finally {
      setTesting(false);
    }
  };

  const handleTestPrint = async (type: 'kitchen' | 'front') => {
    const ip = type === 'kitchen' ? kitchenPrinterIp : frontPrinterIp;
    const port = parseInt(type === 'kitchen' ? kitchenPrinterPort : frontPrinterPort) || 9100;
    
    setTesting(true);
    try {
      const INIT = '\x1B@';
      const CUT = '\x1DVA\x00';
      const testReceipt = INIT + 
        '================================\n' +
        '       PRINTER TEST\n' +
        '================================\n' +
        `Printer: ${type.toUpperCase()}\n` +
        `IP: ${ip}:${port}\n` +
        `Time: ${new Date().toLocaleTimeString()}\n` +
        '================================\n' +
        '      Test Successful!\n' +
        '================================\n\n\n' +
        CUT;
      
      const result = await printToThermal(ip, port, testReceipt);
      
      if (result.success) {
        Alert.alert('Success', `Test print sent to ${type} printer!`);
      } else {
        Alert.alert('Error', result.error || 'Failed to print');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to print');
    } finally {
      setTesting(false);
    }
  };

  const handleOpenWebPOS = () => {
    if (restaurant?.slug) {
      const url = `https://mini.restorank.ai/k/${restaurant.slug}`;
      Linking.openURL(url);
    } else {
      Alert.alert('Error', 'Restaurant not configured');
    }
  };

  const handleOpenMiniPOS = () => {
    if (restaurant?.slug) {
      const url = `https://mini.restorank.ai/mini/${restaurant.slug}`;
      Linking.openURL(url);
    } else {
      Alert.alert('Error', 'Restaurant not configured');
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to disconnect this device?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', style: 'destructive', onPress: logout },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Restaurant</Text>
        <View style={styles.card}>
          <Text style={styles.restaurantName}>{settings?.restaurantName || restaurant?.name}</Text>
          <Text style={styles.restaurantSlug}>ID: {restaurant?.slug}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        
        <TouchableOpacity 
          style={[styles.actionButton, styles.drawerButton]} 
          onPress={handleOpenDrawer}
          disabled={testing}
        >
          <Text style={styles.actionIcon}>💵</Text>
          <Text style={styles.actionButtonText}>Open Cash Drawer</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.actionButton, styles.posButton]} 
          onPress={handleOpenWebPOS}
        >
          <Text style={styles.actionIcon}>🖥️</Text>
          <Text style={styles.actionButtonText}>Open Self-Order Kiosk</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.actionButton, styles.miniButton]} 
          onPress={handleOpenMiniPOS}
        >
          <Text style={styles.actionIcon}>📱</Text>
          <Text style={styles.actionButtonText}>Open Mini POS</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Kitchen Printer</Text>
        <View style={styles.printerRow}>
          <TextInput
            style={[styles.input, styles.ipInput]}
            value={kitchenPrinterIp}
            onChangeText={setKitchenPrinterIp}
            placeholder="IP Address"
            keyboardType="numeric"
          />
          <Text style={styles.colon}>:</Text>
          <TextInput
            style={[styles.input, styles.portInput]}
            value={kitchenPrinterPort}
            onChangeText={setKitchenPrinterPort}
            placeholder="Port"
            keyboardType="numeric"
          />
        </View>
        <View style={styles.buttonRow}>
          <TouchableOpacity 
            style={[styles.testButton, styles.halfButton]} 
            onPress={() => handleTestPrint('kitchen')}
            disabled={testing}
          >
            <Text style={styles.testButtonText}>
              {testing ? 'Testing...' : 'Test Print'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.saveButton, styles.halfButton]} 
            onPress={saveKitchenConfig}
          >
            <Text style={styles.saveButtonText}>Save</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Front Printer (Receipt)</Text>
        <View style={styles.printerRow}>
          <TextInput
            style={[styles.input, styles.ipInput]}
            value={frontPrinterIp}
            onChangeText={setFrontPrinterIp}
            placeholder="IP Address"
            keyboardType="numeric"
          />
          <Text style={styles.colon}>:</Text>
          <TextInput
            style={[styles.input, styles.portInput]}
            value={frontPrinterPort}
            onChangeText={setFrontPrinterPort}
            placeholder="Port"
            keyboardType="numeric"
          />
        </View>
        <View style={styles.buttonRow}>
          <TouchableOpacity 
            style={[styles.testButton, styles.halfButton]} 
            onPress={() => handleTestPrint('front')}
            disabled={testing}
          >
            <Text style={styles.testButtonText}>
              {testing ? 'Testing...' : 'Test Print'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.saveButton, styles.halfButton]} 
            onPress={saveFrontConfig}
          >
            <Text style={styles.saveButtonText}>Save</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Disconnect Device</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 50 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#FF6B6B',
    padding: 20,
    paddingTop: 50,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
  },
  restaurantName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  restaurantSlug: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  actionIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  drawerButton: {
    backgroundColor: '#9c27b0',
  },
  posButton: {
    backgroundColor: '#2196f3',
  },
  miniButton: {
    backgroundColor: '#4caf50',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  printerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  ipInput: {
    flex: 1,
  },
  portInput: {
    width: 80,
  },
  colon: {
    fontSize: 20,
    marginHorizontal: 8,
    color: '#666',
  },
  testButton: {
    backgroundColor: '#FF6B6B',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  testButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  halfButton: {
    flex: 1,
  },
  saveButton: {
    backgroundColor: '#4caf50',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  logoutButton: {
    backgroundColor: '#f44336',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
