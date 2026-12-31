// The loading picture for light graphics: the City Gate at dusk, drawn in lines and flat colour. It is sharp on any screen, needs no download
// of its own and no graphics chip. The outline of the gate is the real one, from gateform.js, at 9.6 units to the metre.
const leg='M56 6H154V-28Q90-84 77-148V-240H63V-137H56Z',palm=(x,y,s,o=1)=>`<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}"><path d="M-2 0Q1-34-1-66H3Q4-32 4 0Z"/>${[-160,-128,-94,-58,-22,14].map((a,i)=>`<path transform="translate(1 -66) rotate(${a})" d="M0 0Q18-${9+i%2*3} 40 6Q19 3 0 3Z"/>`).join('')}</g>`,
 tree=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-2 0V-22H2V0Z"/><path d="M-26-24Q-28-42-12-44Q-4-56 9-48Q26-48 25-32Q30-22 14-20H-16Q-25-19-26-24Z"/></g>`;
const block=[[170,64,46],[222,92,30],[258,52,58],[322,118,26],[352,74,40],[398,48,36],[772,56,44],[820,104,28],[852,70,52],[910,132,24],[938,60,60],[1004,88,34],[1044,46,60]].map(([x,h,w])=>`<path d="M${x} 528v-${h}h${w}v${h}z"/>`).join('');
export const art=()=>`<svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
<linearGradient id="a1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#e9d9ba"/></linearGradient>
<linearGradient id="a2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d5143"/><stop offset=".85" stop-color="#0b0a10"/></linearGradient>
<linearGradient id="a3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4c4d"/><stop offset=".8" stop-color="#0b0a10"/></linearGradient>
<radialGradient id="a4"><stop offset="0" stop-color="#fff1c9"/><stop offset=".3" stop-color="#ffdf9a" stop-opacity=".75"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient></defs>
<circle cx="600" cy="452" r="330" fill="url(#a4)"/><circle cx="600" cy="478" r="42" fill="#fff4d6"/>
<path fill="#b8936a" opacity=".55" d="M0 470Q90 424 190 446Q250 392 330 410Q404 430 470 462Q600 484 720 458Q800 404 890 398Q960 356 1040 396Q1120 414 1200 440V540H0Z"/>
<g fill="#7f6f57" opacity=".6">${block}</g>
<path fill="#4c6650" d="M0 508Q180 486 400 512T820 508T1200 498V560H0Z"/><g fill="#24463a">${[[70,532,1.1],[196,524,.8],[290,530,.95],[420,524,.6],[786,524,.62],[900,530,1],[1010,526,.8],[1130,534,1.15]].map(t=>tree(...t)).join('')}</g>
<path fill="url(#a2)" d="M0 526H1200V700H0Z"/><path fill="url(#a3)" d="M572 540H628L900 700H300Z"/><path fill="#ffc64d" d="M598.600 546h2.800l.8 12h-4.400zM597.200 570h5.600l1.200 18h-8z"/><path class="close" fill="#ffc64d" d="M595 606h10l2 28h-14zM591.500 658h17l3 42h-23z"/>
<g transform="translate(600 540)"><path d="M-68-226 68-150M68-226-68-150" stroke="#6b5f4a" stroke-width="1.600" fill="none"/><path fill="#0c8a4b" d="M-20-207h13.400v38h-13.400zM6.600-207h13.400v38H6.600z"/><path fill="#fff" d="M-6.600-207H6.600v38H-6.600z"/>
<g fill="url(#a1)"><path d="${leg}"/><path transform="scale(-1 1)" d="${leg}"/><path d="M-57-138H57v31H-57z"/></g><path fill="#c9b48c" opacity=".55" d="M-57-107H57v4H-57zM56 6V-103h5V6zM-56 6V-103h-5V6z"/><path fill="#17181b" d="M-7-127H7V-120Q6-113 0-110Q-6-113-7-120Z"/><path d="M-6-125 0-119 6-125M0-119V-111" stroke="#fff" stroke-width="1.800" fill="none"/><path fill="#c8202a" d="M-8-133Q-3-131 0-134Q3-131 8-133Q5-128 0-128Q-5-128-8-133Z"/></g>
<g fill="#16352b">${palm(388,574,1.35)}${palm(452,556,.95)}${palm(748,556,.95)}${palm(812,574,1.35)}${palm(250,600,1.8)}${palm(950,600,1.8)}</g></svg>
<i class="cloud"></i><i class="cloud two"></i>`;
