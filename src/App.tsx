import { useCallback, useEffect, useRef, useState } from 'react'

const CONFIG = {
  gameSeconds: 120,
  maxCustomers: 3,
  customerWaitSeconds: 25,
  firstVisitSeconds: 1,
  initialVisitGapSeconds: 9,
  visitSpeedupSteps: 5,
  fastestVisitSeconds: 4,
  prices: { strawberry: 3000, tangerine: 3500, kiwi: 4000, shine: 4500 },
} as const

type Fruit = keyof typeof CONFIG.prices
type GameStatus = 'intro' | 'playing' | 'ended'
type Step = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7
type Customer = { id: number; fruit: Fruit; timeLeft: number; look: number }
type Recipe = { fruit: Fruit; step: Step }

const FRUITS: Record<Fruit, { name: string; color: string; price: number }> = {
  strawberry: { name: '딸기', color: '#ec5676', price: CONFIG.prices.strawberry },
  tangerine: { name: '감귤', color: '#f5a432', price: CONFIG.prices.tangerine },
  kiwi: { name: '키위', color: '#74a944', price: CONFIG.prices.kiwi },
  shine: { name: '샤인머스캣', color: '#9dbe49', price: CONFIG.prices.shine },
}
const FRUIT_KEYS = Object.keys(FRUITS) as Fruit[]
const fmt = (value: number) => `${value.toLocaleString('ko-KR')}원`
const moneyText = (value: number) => `+${(value / 1000).toFixed(1).replace('.0', '')}천원`

function FruitArt({ fruit, size = 42, inside = false }: { fruit: Fruit; size?: number; inside?: boolean }) {
  const common = { width: size, height: size, viewBox: '0 0 64 64', role: 'img' as const, 'aria-label': FRUITS[fruit].name }
  if (fruit === 'strawberry') return <svg {...common} viewBox="0 0 64 64"><path d="M20 17c2-10 9-12 13-5 6-8 14-4 12 5 13 4 13 16 1 30L34 59 21 47C7 33 8 21 20 17Z" fill="#ee5270" stroke="#bd3859" strokeWidth="3"/><path d="M24 15c4-6 9-5 10 1 5-7 11-5 11 1" fill="none" stroke="#67a65b" strokeWidth="5" strokeLinecap="round"/>{[24,39,49,19,31,43,27,38].map((x, i) => <ellipse key={i} cx={x} cy={24 + (i % 4) * 7} rx="1.5" ry="2.3" fill="#ffe49a"/>)}<path d="M19 22q5-6 10-2" fill="none" stroke="#ffabb5" strokeWidth="3" strokeLinecap="round"/></svg>
  if (fruit === 'tangerine') return <svg {...common}><circle cx="32" cy="34" r="23" fill="#f6a530" stroke="#d87d23" strokeWidth="3"/><path d="M32 12c1-7 8-8 13-5-1 6-6 9-13 7" fill="#67a65b" stroke="#4a8b4d" strokeWidth="2"/><path d="M18 27q5-9 14-8" fill="none" stroke="#ffd27a" strokeWidth="4" strokeLinecap="round"/>{inside && <><circle cx="32" cy="35" r="13" fill="#ffdc89" stroke="#fff2c8" strokeWidth="3"/><path d="M32 22v26M19 35h26M23 26l18 18m0-18L23 44" stroke="#f7ac38" strokeWidth="2"/></>}</svg>
  if (fruit === 'kiwi') return <svg {...common}><ellipse cx="32" cy="34" rx="23" ry="21" fill="#a86c43" stroke="#805035" strokeWidth="3"/><path d="M18 27q5-8 12-7" fill="none" stroke="#dca276" strokeWidth="4" strokeLinecap="round"/>{inside ? <><circle cx="32" cy="34" r="16" fill="#9ecb60" stroke="#f4e8bc" strokeWidth="3"/><circle cx="32" cy="34" r="5" fill="#fff5d4"/>{Array.from({ length: 10 }, (_, i) => <ellipse key={i} cx={32 + Math.cos(i * Math.PI / 5) * 10} cy={34 + Math.sin(i * Math.PI / 5) * 10} rx="1.2" ry="2.1" fill="#44372e" transform={`rotate(${i * 36} ${32 + Math.cos(i * Math.PI / 5) * 10} ${34 + Math.sin(i * Math.PI / 5) * 10})`}/>)}</> : <>{[23,31,39,27,36,45,19,33,41].map((x, i) => <ellipse key={i} cx={x} cy={23 + (i % 4) * 7} rx="1.1" ry="1.7" fill="#e7c49c"/>)}</>}</svg>
  return <svg {...common}><path d="M22 15c-2-8 5-12 10-6 4-7 12-3 10 5 15 2 19 14 13 30-5 13-16 17-25 12C15 52 9 43 11 30c1-9 5-14 11-15Z" fill="#9dbd45" stroke="#789b38" strokeWidth="3"/><path d="M31 12c1-5 5-7 10-6" fill="none" stroke="#58894d" strokeWidth="4" strokeLinecap="round"/><path d="M19 23q5-7 11-5" fill="none" stroke="#d4e98e" strokeWidth="3" strokeLinecap="round"/>{inside && <><circle cx="32" cy="34" r="15" fill="#f5f1c5" stroke="#fdfce8" strokeWidth="2"/><circle cx="32" cy="34" r="5" fill="#9dbd45"/>{Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx={32 + Math.cos(i * Math.PI / 4) * 10} cy={34 + Math.sin(i * Math.PI / 4) * 10} rx="2" ry="1.2" fill="#7d5733" transform={`rotate(${i * 45} ${32 + Math.cos(i * Math.PI / 4) * 10} ${34 + Math.sin(i * Math.PI / 4) * 10})`}/>)}</>}</svg>
}

function CustomerArt({ look }: { look: number }) {
  const palettes = [
    { hair: '#54384b', skin: '#ffd6bd', top: '#f184a0', accessory: '#f5cb65' },
    { hair: '#68442c', skin: '#f6c9a5', top: '#87aecf', accessory: '#dca4bf' },
    { hair: '#383a51', skin: '#ffe0c6', top: '#9bb978', accessory: '#e98273' },
  ]
  const p = palettes[look % palettes.length]
  return <svg className="customer-art" viewBox="0 0 100 124" aria-hidden="true"><path d="M9 124c2-25 13-39 41-39s39 14 41 39" fill={p.top} stroke="#a85769" strokeWidth="3"/><path d="M21 50c-6-35 9-44 29-44s35 12 30 45l-7 18-45 1Z" fill={p.hair} stroke="#493047" strokeWidth="3"/><path d="M24 49c0-22 10-34 27-34s27 13 27 35v21c0 19-12 32-27 32S24 89 24 70Z" fill={p.skin} stroke="#d49a84" strokeWidth="2.5"/><path d="M22 52c8-9 11-18 11-29 15 11 30 14 47 12l-2-16C69 2 49 0 35 8 19 16 14 34 22 52Z" fill={p.hair} stroke="#493047" strokeWidth="3"/><path d="M34 65q5 5 10 0m11 0q5 5 10 0" fill="none" stroke="#4d3b47" strokeWidth="3" strokeLinecap="round"/><path d="M43 81q7 7 15 0" fill="none" stroke="#bc6670" strokeWidth="3" strokeLinecap="round"/><circle cx="38" cy="74" r="5" fill="#f39da1" opacity=".55"/><circle cx="66" cy="74" r="5" fill="#f39da1" opacity=".55"/>{look === 1 && <path d="M70 27c7-10 20-5 18 6-2 8-13 9-17 3" fill={p.accessory} stroke="#d99b55" strokeWidth="2"/>}{look === 2 && <path d="m25 34-8-17 18 8m38 0 14-10-5 21" fill={p.hair} stroke="#493047" strokeWidth="3"/>}<path d="M39 104q11 8 22 0" fill="none" stroke="#f8a9ae" strokeWidth="3"/></svg>
}

function BoardArt({ recipe }: { recipe: Recipe | null }) {
  if (!recipe) return <svg className="board-art" viewBox="0 0 360 230" aria-label="비어 있는 조리대"><ellipse cx="180" cy="187" rx="136" ry="18" fill="#a76568" opacity=".18"/><path d="M57 159q0-22 25-28h196q25 6 25 28l-13 23q-4 8-15 8H85q-11 0-15-8Z" fill="#fffbf4" stroke="#d8b8ad" strokeWidth="5"/><ellipse cx="180" cy="157" rx="102" ry="32" fill="#fffdf8" stroke="#e4cac0" strokeWidth="4"/><path d="M97 155q83-34 166 0" fill="none" stroke="#f0e1db" strokeWidth="3"/><text x="180" y="127" textAnchor="middle" fontSize="14" fontWeight="700" fill="#c0a39b">반죽을 톡 눌러 시작해요</text></svg>
  const s = recipe.step
  const wrapped = s >= 5
  const placed = s === 7
  const flattened = s >= 2 && s <= 4
  return <svg className="board-art" viewBox="0 0 360 230" aria-label={`${FRUITS[recipe.fruit].name} 모찌 제작 중`}><ellipse cx="180" cy="184" rx="137" ry="20" fill="#a76568" opacity=".18"/><path d="M55 151q0-21 25-28h200q25 7 25 28l-12 31q-4 9-15 9H82q-11 0-15-9Z" fill="#fffbf4" stroke="#d8b8ad" strokeWidth="5"/><ellipse cx="180" cy="151" rx="107" ry="38" fill="#fffdf8" stroke="#e4cac0" strokeWidth="4"/><ellipse cx="180" cy="150" rx="83" ry="25" fill="#f8eee3" opacity=".8"/>
    {placed && <ellipse cx="180" cy="166" rx="53" ry="12" fill="#d7c2bd" opacity=".35"/>}
    <ellipse cx="180" cy={wrapped ? 130 : flattened ? 143 : 137} rx={wrapped ? 49 : flattened ? 77 : 48} ry={wrapped ? 40 : flattened ? 29 : 37} fill="#f5c6c9" stroke="#dc9da9" strokeWidth="4"/>
    {wrapped && <><path d="M146 126q18-26 39-13m-40 31q25 23 48 11m-23-55q-4 24 3 51" fill="none" stroke="#e9b1b9" strokeWidth="3" strokeLinecap="round"/></>}
    {s >= 3 && s <= 4 && <ellipse cx="180" cy="141" rx="37" ry="14" fill="#8f493d" stroke="#74372f" strokeWidth="3"/>}
    {s === 4 && <g transform="translate(159 103) scale(.68)"><FruitArt fruit={recipe.fruit} size={64} /></g>}
    {s >= 5 && <g transform="translate(157 106) scale(.72)"><FruitArt fruit={recipe.fruit} size={64} inside /></g>}
    {s >= 6 && <g fill="#fffdf4" opacity=".93"><circle cx="143" cy="118" r="3"/><circle cx="208" cy="119" r="3"/><circle cx="222" cy="144" r="2.5"/><circle cx="151" cy="156" r="2.4"/><circle cx="174" cy="95" r="2.2"/></g>}
    {placed && <><path d="M147 80q33-22 66 0" fill="none" stroke="#ed8496" strokeWidth="3"/><text x="180" y="77" textAnchor="middle" fontSize="13" fontWeight="900" fill="#c65d75">완성!</text></>}
  </svg>
}

function ToolIcon({ kind }: { kind: 'dough' | 'roller' | 'bean' | 'starch' | 'plate' | 'trash' }) {
  if (kind === 'dough') return <svg viewBox="0 0 80 64"><ellipse cx="40" cy="50" rx="29" ry="7" fill="#d39ba0" opacity=".3"/><path d="M14 43c1-15 10-27 26-28 16 1 25 13 26 28-9 12-43 15-52 0Z" fill="#f5c7ca" stroke="#d999a2" strokeWidth="3"/><path d="M28 25q11-8 22-2" fill="none" stroke="#ffe7e4" strokeWidth="4" strokeLinecap="round"/></svg>
  if (kind === 'roller') return <svg viewBox="0 0 80 64"><path d="M17 47 61 18" stroke="#9d613f" strokeWidth="7" strokeLinecap="round"/><path d="M23 50 56 28" stroke="#d9a06e" strokeWidth="20" strokeLinecap="round"/><path d="M25 44 54 25" stroke="#f2c58f" strokeWidth="3" strokeLinecap="round"/><path d="m11 46 9 10m42-42 9 9" stroke="#8a5138" strokeWidth="5" strokeLinecap="round"/></svg>
  if (kind === 'bean') return <svg viewBox="0 0 80 64"><path d="M14 38c3-17 19-23 27-17 7-13 26-10 29 2 12 15-4 30-21 26-12 9-35 4-35-11Z" fill="#914d43" stroke="#71362f" strokeWidth="3"/><path d="M27 30q9-7 16-4" fill="none" stroke="#ce8972" strokeWidth="4" strokeLinecap="round"/><path d="M19 49q19 7 39 0" fill="none" stroke="#f3c6be" strokeWidth="3"/></svg>
  if (kind === 'starch') return <svg viewBox="0 0 80 64"><path d="M17 27h46l-5 27H22Z" fill="#fff7ec" stroke="#d8b9a9" strokeWidth="3"/><path d="M21 28q18-18 38 0" fill="#fffdf7" stroke="#e9dbcf" strokeWidth="3"/><circle cx="31" cy="25" r="2" fill="#e6dacf"/><circle cx="43" cy="19" r="2" fill="#e6dacf"/><circle cx="52" cy="25" r="2" fill="#e6dacf"/><path d="M14 55h52" stroke="#bf8d7a" strokeWidth="3" strokeLinecap="round"/></svg>
  if (kind === 'plate') return <svg viewBox="0 0 80 64"><ellipse cx="40" cy="40" rx="32" ry="13" fill="#fffaf4" stroke="#d8b8ad" strokeWidth="3"/><ellipse cx="40" cy="37" rx="23" ry="9" fill="#fffdf9" stroke="#ead7ce" strokeWidth="2"/><ellipse cx="40" cy="40" rx="11" ry="5" fill="#f5c6c9"/><path d="M34 38h12" stroke="#a55b46" strokeWidth="4" strokeLinecap="round"/><circle cx="40" cy="36" r="3" fill="#ed5676"/></svg>
  return <svg viewBox="0 0 80 64"><path d="m24 18 3 34q13 10 27 0l3-34Z" fill="#f3bdc1" stroke="#bf7883" strokeWidth="3"/><path d="M20 18h41" stroke="#a95d68" strokeWidth="7" strokeLinecap="round"/><path d="M33 32h15M34 39h14" stroke="#d9969e" strokeWidth="2" strokeLinecap="round"/><path d="M39 13c-1-6 4-10 9-8" fill="none" stroke="#df929d" strokeWidth="3" strokeLinecap="round"/></svg>
}

export default function App() {
  const [status, setStatus] = useState<GameStatus>('intro')
  const [timeLeft, setTimeLeft] = useState<number>(CONFIG.gameSeconds)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [recipe, setRecipe] = useState<Recipe | null>(null)
  const [sales, setSales] = useState(0)
  const [soldCount, setSoldCount] = useState(0)
  const [failures, setFailures] = useState(0)
  const [combo, setCombo] = useState(0)
  const [bestCombo, setBestCombo] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem('mochi-shop-best') || 0))
  const [notice, setNotice] = useState('손님을 눌러 주문을 확인해요!')
  const [toast, setToast] = useState<{ text: string; kind: 'success' | 'failure'; key: number } | null>(null)
  const [shake, setShake] = useState(false)
  const idRef = useRef(1)
  const arrivalRef = useRef<number>(CONFIG.firstVisitSeconds)
  const toastRef = useRef(0)

  const pop = useCallback((text: string, kind: 'success' | 'failure') => {
    toastRef.current += 1
    setToast({ text, kind, key: toastRef.current })
    if (kind === 'failure') {
      setShake(true)
      window.setTimeout(() => setShake(false), 420)
    }
  }, [])

  const start = () => {
    idRef.current = 1
    arrivalRef.current = CONFIG.firstVisitSeconds
    setTimeLeft(CONFIG.gameSeconds)
    setCustomers([])
    setSelectedId(null)
    setRecipe(null)
    setSales(0)
    setSoldCount(0)
    setFailures(0)
    setCombo(0)
    setBestCombo(0)
    setToast(null)
    setNotice('손님을 눌러 주문을 확인해요!')
    setStatus('playing')
  }

  useEffect(() => {
    if (status !== 'playing') return
    const timer = window.setTimeout(() => {
      if (timeLeft <= 1) {
        setTimeLeft(0)
        setStatus('ended')
        setCustomers([])
        setSelectedId(null)
        setRecipe(null)
        setNotice('오늘 영업은 끝났어요!')
        return
      }
      setTimeLeft(timeLeft - 1)
      const expired = customers.filter((customer) => customer.timeLeft <= 1)
      const alive = customers.filter((customer) => customer.timeLeft > 1).map((customer) => ({ ...customer, timeLeft: customer.timeLeft - 1 }))
      if (expired.length) {
        setFailures(failures + expired.length)
        setCombo(0)
        setNotice(expired.length > 1 ? '기다리다 간 손님이 있어요…' : '손님이 기다리다 돌아갔어요…')
        pop('주문 시간 초과!', 'failure')
        if (expired.some((customer) => customer.id === selectedId)) {
          setRecipe(null)
          setSelectedId(null)
        }
      }
      arrivalRef.current -= 1
      if (arrivalRef.current <= 0 && alive.length < CONFIG.maxCustomers) {
        const progress = (CONFIG.gameSeconds - (timeLeft - 1)) / CONFIG.gameSeconds
        const gap = Math.max(CONFIG.fastestVisitSeconds, CONFIG.initialVisitGapSeconds - Math.floor(progress * CONFIG.visitSpeedupSteps))
        arrivalRef.current = gap
        const id = idRef.current++
        const fruit = FRUIT_KEYS[Math.floor(Math.random() * FRUIT_KEYS.length)]
        alive.push({ id, fruit, timeLeft: CONFIG.customerWaitSeconds, look: Math.floor(Math.random() * 3) })
        if (selectedId === null) setSelectedId(id)
        setNotice('새 손님이 왔어요! 주문을 확인해 주세요.')
      }
      setCustomers(alive)
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [status, timeLeft, selectedId, customers, failures, pop])

  useEffect(() => {
    if (sales > best) {
      setBest(sales)
      localStorage.setItem('mochi-shop-best', String(sales))
    }
  }, [sales, best])

  const selectedCustomer = customers.find((customer) => customer.id === selectedId) ?? null
  const failRecipe = (message: string) => {
    setFailures((value) => value + 1)
    setCombo(0)
    setRecipe(null)
    setNotice(message)
    pop('앗, 모찌가 망가졌어요!', 'failure')
  }
  const beginRecipe = () => {
    if (!selectedCustomer) { setNotice('먼저 모찌를 받을 손님을 눌러주세요!'); return }
    if (recipe) { failRecipe('반죽을 먼저 정리하고 다시 시작해요.'); return }
    setRecipe({ fruit: selectedCustomer.fruit, step: 1 })
    setNotice('통통한 찹쌀 반죽을 준비했어요! 다음은 밀대예요.')
  }
  const advance = (expected: Step, next: Step, message: string, fruit?: Fruit) => {
    if (!recipe || recipe.step !== expected) { failRecipe('앗, 재료 순서가 달라요! 다시 만들어봐요.'); return }
    if (fruit && fruit !== recipe.fruit) { failRecipe(`주문은 ${FRUITS[recipe.fruit].name}예요! 과일을 확인해요.`); return }
    setRecipe({ ...recipe, step: next })
    setNotice(message)
  }
  const serve = (customer: Customer) => {
    if (!recipe || recipe.step !== 7) {
      setSelectedId(customer.id)
      setNotice(`${FRUITS[customer.fruit].name} 모찌를 만들어 주세요!`)
      return
    }
    if (customer.fruit !== recipe.fruit) {
      setCustomers((items) => items.filter((item) => item.id !== customer.id))
      setFailures((value) => value + 1)
      setCombo(0)
      setRecipe(null)
      setSelectedId(null)
      setNotice('앗! 다른 모찌가 나와 손님이 돌아갔어요.')
      pop('주문이 달라요!', 'failure')
      return
    }
    const nextCombo = combo + 1
    const price = FRUITS[customer.fruit].price
    const bonus = nextCombo > 1 ? (nextCombo - 1) * 500 : 0
    const earned = price + bonus
    setSales((value) => value + earned)
    setSoldCount((value) => value + 1)
    setCombo(nextCombo)
    setBestCombo((value) => Math.max(value, nextCombo))
    setCustomers((items) => items.filter((item) => item.id !== customer.id))
    setRecipe(null)
    setSelectedId(null)
    setNotice(`${FRUITS[customer.fruit].name} 모찌 배달 완료!${bonus ? ` 콤보 보너스 ${fmt(bonus)}!` : ''}`)
    pop(moneyText(earned), 'success')
  }

  const nextStep = recipe?.step
  return <main className="game-shell">
    <header className="hud">
      <div className="brand"><span className="brand-mark">もち</span><div><b>모찌모찌 과일가게</b><small>오늘도 말랑하게, 행복하게!</small></div></div>
      <div className="stat clock-stat"><span className="stat-icon">◷</span><div><small>남은 시간</small><b className={timeLeft <= 20 ? 'urgent' : ''}>{String(Math.floor(timeLeft / 60)).padStart(2, '0')}:{String(timeLeft % 60).padStart(2, '0')}</b></div></div>
      <div className="stat sales-stat"><span className="stat-icon">₩</span><div><small>오늘 매출</small><b>{fmt(sales)}</b></div></div>
      <div className="stat combo-stat"><span className="stat-icon">✿</span><div><small>연속 주문</small><b>{combo}<em> COMBO</em></b></div></div>
      <div className="stat best-stat"><span className="stat-icon">★</span><div><small>최고 기록</small><b>{fmt(best)}</b></div></div>
      {status === 'playing' && <button className="restart-mini" aria-label="게임 다시 시작" onClick={start}>↻</button>}
    </header>

    <section className="shop-scene">
      <div className="back-wall"><div className="window"><span className="window-sun">☀</span><span className="cloud cloud-one"/><span className="cloud cloud-two"/><div className="window-sill"/><div className="flower-pot"><i/><i/><b/></div></div><div className="wall-shelf"><span className="shelf-jar jar-pink"/><span className="shelf-jar jar-green"/><span className="shelf-jar jar-cream"/><div className="shelf-line"/></div><div className="shop-sign"><span>♡</span> 오늘의 모찌 <span>♡</span><small>FRESH & FLUFFY</small></div><div className="wall-clock">{String(Math.floor((120 - timeLeft) / 60)).padStart(2, '0')}:{String((120 - timeLeft) % 60).padStart(2, '0')}</div></div>

      <div className="customers-zone">
        <div className="zone-label"><span>어서 오세요!</span><span className="open-badge"><i/> 영업 중</span></div>
        <div className="customer-row">
          {customers.map((customer, index) => {
            const active = selectedId === customer.id
            const ratio = customer.timeLeft / CONFIG.customerWaitSeconds
            return <button key={customer.id} className={`customer-card ${active ? 'active' : ''} ${shake && customer.id === selectedId ? 'shake' : ''}`} onClick={() => serve(customer)} aria-label={`${FRUITS[customer.fruit].name} 모찌를 주문한 손님, 남은 시간 ${customer.timeLeft}초`}>
              <div className="speech"><div className="speech-title">하나 주세요!</div><div className="speech-order"><FruitArt fruit={customer.fruit} size={35} /><span>{FRUITS[customer.fruit].name}<small>모찌</small></span></div></div>
              <div className="person-wrap"><CustomerArt look={customer.look}/><span className="person-bag">{index === 1 ? '👜' : '♡'}</span></div>
              <div className="wait-track"><span className={ratio > .55 ? 'time-safe' : ratio > .25 ? 'time-warn' : 'time-low'} style={{ width: `${ratio * 100}%` }}/></div>
              <span className="customer-price">{fmt(FRUITS[customer.fruit].price)}</span>
              {active && <span className="selected-tag">주문 선택됨</span>}
            </button>
          })}
          {Array.from({ length: CONFIG.maxCustomers - customers.length }, (_, i) => <div className="empty-customer" key={`empty-${i}`}><span className="empty-sparkle">✧</span><span>다음 손님</span><small>곧 도착해요</small></div>)}
        </div>
      </div>

      <div className="counter-front"><div className="counter-top"><div className="counter-caption"><span className="tiny-heart">♥</span> 말랑말랑 조리대 <span className="tiny-heart">♥</span></div><div className="counter-holes"><i/><i/><i/></div></div>
        <div className={`work-surface ${shake ? 'surface-shake' : ''}`}><div className="recipe-label">{recipe ? <><span className="recipe-dot" style={{ background: FRUITS[recipe.fruit].color }}/>{FRUITS[recipe.fruit].name} 모찌 만드는 중 <small>· {recipe.step}/7</small></> : '모찌 만드는 곳'}</div><BoardArt recipe={recipe}/>{toast && <div key={toast.key} className={`float-toast ${toast.kind}`}>{toast.kind === 'success' ? '✧' : '✦'} {toast.text}</div>}<div className="work-hint">{notice}</div></div>
      </div>

      <button className={`trash-bin ${recipe ? 'trash-ready' : ''}`} onClick={() => { if (recipe) { setRecipe(null); setNotice('모찌를 버렸어요. 새로 만들어볼까요?'); pop('퐁당! 폐기 완료', 'failure') } else setNotice('버릴 모찌가 없어요!') }} aria-label="모찌 폐기"><ToolIcon kind="trash"/><span>쓰레기통</span><small>클릭해 폐기</small></button>

      <section className="tool-counter" aria-label="재료와 조리 도구">
        <div className="tool-intro"><b>모찌 만들기</b><small>순서대로 톡톡 눌러주세요!</small><div className="recipe-progress"><span className={nextStep && nextStep >= 1 ? 'done' : ''}/><span className={nextStep && nextStep >= 2 ? 'done' : ''}/><span className={nextStep && nextStep >= 3 ? 'done' : ''}/><span className={nextStep && nextStep >= 4 ? 'done' : ''}/><span className={nextStep && nextStep >= 5 ? 'done' : ''}/><span className={nextStep && nextStep >= 6 ? 'done' : ''}/><span className={nextStep && nextStep >= 7 ? 'done' : ''}/></div></div>
        <button className={`ingredient ${!recipe ? 'can-use' : ''} ${nextStep === 1 ? 'step-glow' : ''}`} onClick={beginRecipe}><span className="ingredient-art"><ToolIcon kind="dough"/></span><b>찹쌀 반죽</b><small>{recipe ? '먼저 완성해요' : '첫 단계'}</small><span className="tool-number">1</span></button>
        <button className={`ingredient ${nextStep === 1 ? 'can-use step-glow' : ''}`} onClick={() => advance(1, 2, '반죽을 넓게 펼쳤어요! 팥앙금을 올려요.')}><span className="ingredient-art"><ToolIcon kind="roller"/></span><b>밀대</b><small>반죽 펼치기</small><span className="tool-number">2</span></button>
        <button className={`ingredient ${nextStep === 2 ? 'can-use step-glow' : ''}`} onClick={() => advance(2, 3, '달콤한 팥앙금을 톡! 과일을 올려요.')}><span className="ingredient-art"><ToolIcon kind="bean"/></span><b>팥앙금</b><small>앙금 올리기</small><span className="tool-number">3</span></button>
        <div className={`fruit-tray ${nextStep === 3 ? 'can-use step-glow' : ''}`}><div className="fruit-tray-label">주문 과일</div>{FRUIT_KEYS.map((fruit) => <button className={`fruit-button ${nextStep !== 3 ? 'muted' : ''}`} key={fruit} onClick={() => advance(3, 4, `${FRUITS[fruit].name} 쏙! 반죽을 감싸요.`, fruit)} aria-label={`${FRUITS[fruit].name} 올리기`}><FruitArt fruit={fruit} size={38}/><span>{FRUITS[fruit].name}</span></button>)}</div>
        <button className={`ingredient ${nextStep === 4 ? 'can-use step-glow' : ''}`} onClick={() => advance(4, 5, '동글동글 감쌌어요! 전분 가루를 묻혀요.')}><span className="ingredient-art wrap-art"><span>◉</span></span><b>감싸기</b><small>동글동글</small><span className="tool-number">5</span></button>
        <button className={`ingredient ${nextStep === 5 ? 'can-use step-glow' : ''}`} onClick={() => advance(5, 6, '보송하게 완성! 이제 접시에 담아요.')}><span className="ingredient-art"><ToolIcon kind="starch"/></span><b>전분 가루</b><small>보송보송</small><span className="tool-number">6</span></button>
        <button className={`ingredient ${nextStep === 6 ? 'can-use step-glow' : ''}`} onClick={() => advance(6, 7, '완성! 주문 손님을 클릭해 배달해요.')}><span className="ingredient-art"><ToolIcon kind="plate"/></span><b>접시</b><small>예쁘게 담기</small><span className="tool-number">7</span></button>
      </section>
      <div className="scene-floor"/>
    </section>

    {status !== 'playing' && <div className="modal-scrim"><div className={`game-modal ${status === 'ended' ? 'result-modal' : ''}`}>
      <div className="modal-logo"><span>もち</span><i>✿</i></div>
      {status === 'intro' ? <><div className="modal-kicker">오늘의 작은 행복, 모찌 한 입</div><h1>모찌모찌<br/><em>과일가게</em></h1><p className="modal-desc">말랑말랑 모찌를 만들어<br/>기다리는 손님에게 배달해요!</p><div className="howto"><b>만드는 순서</b><div><span>반죽</span><i>›</i><span>밀대</span><i>›</i><span>앙금</span><i>›</i><span>과일</span><i>›</i><span>감싸기</span><i>›</i><span>전분</span><i>›</i><span>접시</span></div><small>손님을 눌러 주문을 고르고, 완성한 모찌를 건네주세요.</small></div><button className="start-button" onClick={start}>가게 문 열기 <span>→</span></button><small className="modal-foot">120초 동안 최고 매출에 도전!</small></> : <><div className="modal-kicker">오늘도 고생 많았어요!</div><h1>오늘의<br/><em>장사 결과</em></h1><div className="result-score"><small>총 매출</small><b>{fmt(sales)}</b><span>{sales >= best && sales > 0 ? '새로운 최고 기록이에요! ✨' : `최고 기록 ${fmt(best)}`}</span></div><div className="result-grid"><div><small>판매량</small><b>{soldCount}개</b></div><div><small>실패 횟수</small><b>{failures}회</b></div><div><small>최대 콤보</small><b>{bestCombo} COMBO</b></div></div><button className="start-button" onClick={start}>다시 도전하기 <span>↻</span></button></>}
    </div></div>}
    <footer className="tiny-footer">작은 과일, 커다란 행복 <span>✿</span> MOCHI MOCHI SHOP</footer>
  </main>
}
