import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { bridgeApi, PrintJob } from '../services/api';
import { useStore } from '../services/store';
import { printToThermal, ESC_POS } from '../services/printer';

export function PrintScreen() {
  const [printJobs, setPrintJobs] = useState<PrintJob[]>([]);
  const [printing, setPrinting] = useState<string | null>(null);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const isAuthenticated = useStore((s) => s.isAuthenticated);
  const localPrinterConfig = useStore((s) => s.localPrinterConfig);
  const loadPrinterConfig = useStore((s) => s.loadPrinterConfig);

  useEffect(() => {
    loadPrinterConfig();
  }, []);

  const pollPrintJobs = async () => {
    if (!isAuthenticated) return;
    
    try {
      const jobs = await bridgeApi.getPrintJobs();
      if (jobs.length > 0) {
        setPrintJobs((prev) => [...jobs, ...prev].slice(0, 50));
        for (const job of jobs) {
          await handlePrint(job);
        }
      }
    } catch (error) {
      console.log('Poll error:', error);
    }
  };

  const handlePrint = async (job: PrintJob) => {
    setPrinting(job.id);
    
    try {
      const receiptData = formatReceipt(job);
      
      const printerConfig = job.type === 'kot' 
        ? localPrinterConfig?.kitchen 
        : localPrinterConfig?.front;
      
      const printerIp = printerConfig?.ip || job.printerIp;
      const printerPort = printerConfig?.port || job.printerPort;
      
      console.log('Printing to:', printerIp, printerPort);
      
      const result = await printToThermal(printerIp, printerPort, receiptData);
      
      if (result.success) {
        await bridgeApi.completePrintJob(job.id, true);
        setPrintJobs((prev) =>
          prev.map((j) =>
            j.id === job.id ? { ...j, status: 'acknowledged' } : j
          )
        );
      } else {
        console.error('Print failed:', result.error);
        await bridgeApi.completePrintJob(job.id, false, result.error);
        setPrintJobs((prev) =>
          prev.map((j) =>
            j.id === job.id ? { ...j, status: 'failed' } : j
          )
        );
      }
    } catch (error: any) {
      console.error('Print error:', error);
      await bridgeApi.completePrintJob(job.id, false, error.message || 'Print failed');
    } finally {
      setPrinting(null);
    }
  };

  const formatReceipt = (job: PrintJob): string => {
    const INIT = '\x1B@';
    const CUT = '\x1DVA\x00';
    const DRAWER_KICK = '\x1Bp\x00\x19\x19';
    
    if (job.type === 'drawer') {
      return INIT + DRAWER_KICK;
    }

    const width = 32;
    const divider = '='.repeat(width);
    const thinDivider = '-'.repeat(width);
    
    let output = INIT;

    output += divider + '\n';
    output += centerText(job.restaurantName || 'Restaurant', width) + '\n';
    output += divider + '\n';
    
    if (job.type === 'kot') {
      output += centerText('** KITCHEN ORDER **', width) + '\n';
    }
    
    output += `Order #: ${job.orderNumber}\n`;
    output += `Time: ${new Date(job.createdAt).toLocaleTimeString()}\n`;
    output += thinDivider + '\n';

    for (const item of job.items || []) {
      if (job.type === 'kot') {
        output += `[${item.quantity}] ${item.name}\n`;
      } else {
        const qty = `${item.quantity}x ${item.name}`;
        const price = `RM ${(parseFloat(item.price) * item.quantity).toFixed(2)}`;
        output += padLine(qty, price, width) + '\n';
      }
    }

    output += thinDivider + '\n';

    if (job.type === 'receipt' && job.total) {
      output += padLine('TOTAL', `RM ${parseFloat(job.total).toFixed(2)}`, width) + '\n';
      output += divider + '\n';
      output += centerText('Thank you!', width) + '\n';
      if (job.branding) {
        output += centerText(job.branding, width) + '\n';
      }
      output += '\n\n';
      output += CUT;
      output += DRAWER_KICK;
    } else {
      output += '\n\n';
      output += CUT;
    }

    return output;
  };

  const centerText = (text: string, width: number): string => {
    const padding = Math.max(0, Math.floor((width - text.length) / 2));
    return ' '.repeat(padding) + text;
  };

  const padLine = (left: string, right: string, width: number): string => {
    const spaces = Math.max(1, width - left.length - right.length);
    return left + ' '.repeat(spaces) + right;
  };

  useEffect(() => {
    pollPrintJobs();
    pollingRef.current = setInterval(pollPrintJobs, 3000);
    
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, [isAuthenticated]);

  const renderJob = ({ item }: { item: PrintJob }) => (
    <View style={[styles.jobCard, item.status === 'acknowledged' && styles.jobComplete]}>
      <View style={styles.jobHeader}>
        <Text style={styles.orderNumber}>#{item.orderNumber}</Text>
        <Text style={[styles.jobType, item.type === 'kot' && styles.kotType, item.type === 'drawer' && styles.drawerType]}>
          {item.type === 'drawer' ? 'DRAWER' : item.type.toUpperCase()}
        </Text>
      </View>
      <Text style={styles.jobTime}>
        {new Date(item.createdAt).toLocaleTimeString()}
      </Text>
      <Text style={styles.jobItems}>
        {(item.items || []).map((i) => `${i.quantity}x ${i.name}`).join(', ')}
      </Text>
      <View style={styles.jobFooter}>
        <Text style={styles.printer}>{item.printerIp}</Text>
        <Text style={[styles.status, item.status === 'acknowledged' && styles.statusComplete]}>
          {printing === item.id ? 'Printing...' : item.status}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Print Queue</Text>
        <TouchableOpacity onPress={pollPrintJobs}>
          <Text style={styles.refreshText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {printJobs.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No print jobs</Text>
          <Text style={styles.emptySubtext}>Polling every 3 seconds...</Text>
        </View>
      ) : (
        <FlatList
          data={printJobs}
          renderItem={renderJob}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FF6B6B',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  refreshText: {
    color: '#fff',
    fontSize: 14,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
  emptySubtext: {
    fontSize: 12,
    color: '#ccc',
    marginTop: 8,
  },
  list: {
    padding: 16,
  },
  jobCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#FF6B6B',
  },
  jobComplete: {
    borderLeftColor: '#28a745',
    opacity: 0.7,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderNumber: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  jobType: {
    backgroundColor: '#28a745',
    color: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    fontSize: 12,
    fontWeight: '600',
  },
  kotType: {
    backgroundColor: '#ff9800',
  },
  drawerType: {
    backgroundColor: '#9c27b0',
  },
  jobTime: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  jobItems: {
    fontSize: 14,
    marginTop: 8,
    color: '#333',
  },
  jobFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  printer: {
    fontSize: 12,
    color: '#999',
  },
  status: {
    fontSize: 12,
    color: '#ff9800',
    fontWeight: '600',
  },
  statusComplete: {
    color: '#28a745',
  },
});
