// This is a simulation of JWT generation for demonstration purposes.
// In a real application, use a library like 'jsonwebtoken' or 'jose'
// and sign with a private key stored securely on the server.

export function createSimulatedJwt(payload: object): string {
  const header = {
    alg: 'HS256',
    typ: 'JWT',
  };

  const encodedHeader = btoa(JSON.stringify(header)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

  const encodedPayload = btoa(JSON.stringify(payload)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

  // In a real scenario, this would be a cryptographic signature
  const signature = btoa('simulated-secure-signature').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

  return `${encodedHeader}.${encodedPayload}.${signature}`;
}
