// Probe: testnet node reachability + Agent Registry contract instances.
import { ConcordiumGRPCNodeClient, credentials } from '@concordium/web-sdk/nodejs';

const client = new ConcordiumGRPCNodeClient(
  'grpc.testnet.concordium.com',
  20000,
  credentials.createSsl(),
  { timeout: 15000 }
);

const status = await client.getConsensusStatus();
console.log('genesisTime:', status.genesisTime?.toISOString());
console.log('lastFinalizedBlock:', status.lastFinalizedBlock?.toString());
console.log('bestBlockHeight:', status.bestBlockHeight?.toString());

for (const [name, index] of [['CIS-8004 testnet', 12802n], ['CIS-8 testnet', 12801n]]) {
  try {
    const info = await client.getInstanceInfo({ index, subindex: 0n });
    console.log(name, '<' + index + ',0> name:', info.name, 'amount:', info.amount.toString());
    console.log('  methods:', info.methods?.slice(0, 12).join(', '));
  } catch (e) {
    console.log(name, '<' + index + ',0> ERROR:', e.message);
  }
}

const ips = await client.getIdentityProviders();
for (const ip of ips) {
  console.log('IP:', ip.ipInfo.ipDescription?.name, '| identity:', ip.ipInfo.ipIdentity, '| url:', ip.ipInfo.ipDescription?.url);
}
