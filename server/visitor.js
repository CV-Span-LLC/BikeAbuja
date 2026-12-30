import { BlockList, isIP } from 'node:net'

// Cloudflare's own addresses, from https://www.cloudflare.com/ips/. Anyone can send a cf-connecting-ip header, so it is
// believed only when the request came from one of these. If Cloudflare adds a range, its visitors just share a limit again.
const CLOUDFLARE = new BlockList()
for (const r of `173.245.48.0/20 103.21.244.0/22 103.22.200.0/22 103.31.4.0/22 141.101.64.0/18 108.162.192.0/18 190.93.240.0/20
188.114.96.0/20 197.234.240.0/22 198.41.128.0/17 162.158.0.0/15 104.16.0.0/13 104.24.0.0/14 172.64.0.0/13 131.0.72.0/22
2400:cb00::/32 2606:4700::/32 2803:f800::/32 2405:b500::/32 2405:8100::/32 2a06:98c0::/29 2c0f:f248::/32`.split(/\s+/)) {
  const [net, bits] = r.split('/'); CLOUDFLARE.addSubnet(net, Number(bits), isIP(net) === 6 ? 'ipv6' : 'ipv4')
}

// the address a request came from: the last one the server's own proxy wrote down, or the visitor behind Cloudflare
export function visitor(headers, socketIp, proxy) {
  if (!proxy) return socketIp
  const ip = String(headers['x-forwarded-for'] || '').split(',').at(-1).trim() || socketIp || '', kind = isIP(ip)
  const real = String(headers['cf-connecting-ip'] || '').trim()
  return kind && isIP(real) && CLOUDFLARE.check(ip, kind === 6 ? 'ipv6' : 'ipv4') ? real : ip
}
