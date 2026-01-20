import TcpSocket from 'react-native-tcp-socket';

export interface PrintResult {
  success: boolean;
  error?: string;
}

export async function printToThermal(
  printerIp: string,
  printerPort: number,
  data: string
): Promise<PrintResult> {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      resolve({ success: false, error: 'Connection timeout' });
    }, 10000);

    try {
      const client = TcpSocket.createConnection(
        { host: printerIp, port: printerPort },
        () => {
          client.write(data, 'utf8');
          
          setTimeout(() => {
            client.destroy();
            clearTimeout(timeout);
            resolve({ success: true });
          }, 500);
        }
      );

      client.on('error', (error) => {
        clearTimeout(timeout);
        client.destroy();
        resolve({ success: false, error: error.message });
      });

      client.on('close', () => {
        clearTimeout(timeout);
      });
    } catch (error: any) {
      clearTimeout(timeout);
      resolve({ success: false, error: error.message || 'Unknown error' });
    }
  });
}

export function buildESCPOS(lines: string[]): string {
  const ESC = '\x1B';
  const GS = '\x1D';
  
  const INIT = ESC + '@';
  const CENTER = ESC + 'a\x01';
  const LEFT = ESC + 'a\x00';
  const BOLD_ON = ESC + 'E\x01';
  const BOLD_OFF = ESC + 'E\x00';
  const CUT = GS + 'V\x00';
  const DRAWER_KICK = ESC + 'p\x00\x19\x19';
  
  let output = INIT;
  
  for (const line of lines) {
    output += line + '\n';
  }
  
  output += '\n\n\n';
  output += CUT;
  
  return output;
}

export const ESC_POS = {
  INIT: '\x1B@',
  CUT: '\x1DV\x00',
  DRAWER_KICK: '\x1Bp\x00\x19\x19',
  BOLD_ON: '\x1BE\x01',
  BOLD_OFF: '\x1BE\x00',
  CENTER: '\x1Ba\x01',
  LEFT: '\x1Ba\x00',
  DOUBLE_HEIGHT: '\x1B!\x10',
  NORMAL: '\x1B!\x00',
};
