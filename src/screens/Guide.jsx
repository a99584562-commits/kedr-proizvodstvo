import { Rocket, DraftingCompass, ShoppingCart, Hammer, CalendarClock, MessageCircle, PackageCheck, MessageSquareWarning, Bot } from 'lucide-react';
import { PageHeader, SectionTitle, Avatar } from '../components/ui.jsx';
import { PEOPLE } from '../data/seed.js';

const STEPS = [
  { Icon: Rocket, title: 'Запустить заказ в производство', when: 'при предоплате', who: ['lapteva', 'robot'], where: 'Сделка → стадия «Договор и предоплата»',
    items: ['Менеджер переводит сделку на стадию «Договор и предоплата», когда клиент внёс предоплату.', 'Робот создаёт производственный заказ: маршрут и нормочасы — из шаблона изделия, срок — из поля сделки «Срок по договору».', 'По материалам из спецификации создаются закупки для снабженца.'],
    result: 'Заказ встаёт в очередь цеха, планировщик сразу считает прогноз отгрузки, менеджер видит дату во вкладке сделки.' },
  { Icon: DraftingCompass, title: 'Подготовить КД и согласовать с клиентом', when: '1–3 рабочих дня', who: ['orlova'], where: 'Производственный заказ → стадия «КД и согласование»',
    items: ['Конструктор получает задачу со сроком из плана. Чертежи и раскрой прикладываются в карточку заказа.', 'После согласования — «Отметить выполнение» в приложении или перенос карточки в канбане.'],
    result: 'Заказ уходит на раскрой, ответственным становится мастер раскроя, ему приходит уведомление.' },
  { Icon: ShoppingCart, title: 'Заказать материалы вовремя', when: 'до даты «заказать до»', who: ['zakharov'], where: 'Приложение → «Снабжение» · смарт-процесс «Закупка»',
    items: ['Снабженец видит, что и к какому дню нужно: «нужно к» считается из плана цеха, «заказать до» — с учётом срока поставщика.', 'В день «заказать до» робот присылает напоминание.', 'Поставщик сдвинул дату — снабженец меняет её в закупке.'],
    result: 'Прогноз всех затронутых заказов пересчитывается, руководитель видит, какая поставка держит какой заказ.' },
  { Icon: Hammer, title: 'Выполнять этапы на участках', when: 'каждую смену', who: ['timofeev', 'galiev', 'belov', 'kuznetsova'], where: 'Чат участка → карточка заказа или канбан',
    items: ['В 7:30 бот присылает в чат участка задание на смену — заказы и часы в порядке очереди.', 'Закончили этап — «Отметить выполнение» или перетащить карточку в канбане на следующую стадию.', 'Дата факта — день отметки. Задним числом отметить нельзя.'],
    result: 'Заказ переходит к следующему мастеру, журнал фиксирует, кто и когда закрыл этап.' },
  { Icon: CalendarClock, title: 'Держать сроки', when: 'ежедневно', who: ['mironov'], where: 'Приложение → «Сроки заказов», «Загрузка цеха»',
    items: ['Плитки и карта сроков показывают, кто опаздывает, кто впритык и кто ждёт материал.', '«Что решить сегодня» предлагает решение: поднять заказ в очереди, ускорить поставку или добавить часы участку.', 'Очередь меняется перетаскиванием, мощность — на экране «Загрузка цеха».'],
    result: 'Опоздание видно за недели, пока его можно исправить. Если заказ всё же опаздывает — робот уведомляет менеджера.' },
  { Icon: MessageCircle, title: 'Ответить клиенту о сроке', when: 'в любой момент', who: ['kovalev', 'lapteva'], where: 'Сделка → вкладка «Производство»',
    items: ['Во вкладке — прогноз отгрузки, текущий этап и причина, если заказ задерживается.', 'Готовый текст для клиента копируется одной кнопкой.', 'Для нового клиента — экран «Срок для клиента»: реальная дата до договора.'],
    result: 'Менеджер называет дату, которую посчитал цех, а не «уточню и перезвоню».' },
  { Icon: PackageCheck, title: 'Упаковать и отгрузить', when: 'по готовности', who: ['kuznetsova', 'petrov'], where: 'Производственный заказ → «ОТК и упаковка»',
    items: ['ОТК отмечает упаковку — заказ готов к отгрузке.', 'Робот переводит сделку в «Доставка и монтаж» и ставит задачу логисту.'],
    result: 'Отгрузка попадает в аналитику: в срок или с опозданием.' },
  { Icon: MessageSquareWarning, title: 'Разобрать рекламацию', when: 'срок ответа — 3 рабочих дня', who: ['lapteva', 'mironov'], where: 'Смарт-процесс «Рекламация»',
    items: ['Рекламация связана со сделкой и заказом: причина, виновный участок, стоимость устранения.', 'Если нужна переделка — создаётся производственный заказ, он встаёт в общую очередь.'],
    result: 'Переделка видна в планировании, причины рекламаций — в аналитике по участкам.' },
];

const B24 = [
  { e: 'Сделка', kind: 'воронка «Продажи мебели»', stages: 'Заявка → Замер → Проект и расчёт → Договор и предоплата → В производстве → Доставка и монтаж → Закрыта', auto: 'На «Договор и предоплата» — создать производственный заказ и закупки; при отгрузке заказа — перевести в «Доставка и монтаж».' },
  { e: 'Производственный заказ', kind: 'смарт-процесс', stages: 'КД и согласование → Раскрой → Кромка → Присадка → Покраска → Сборка → ОТК и упаковка → Отгружен', auto: 'При входе в стадию — ответственный мастер участка и уведомление; при статусе «Опоздание» — уведомить менеджера и руководителя.' },
  { e: 'Закупка', kind: 'смарт-процесс', stages: 'Нужно заказать → Заказано → В пути → На складе → Выдано в цех', auto: 'Напоминание в день «заказать до»; при «На складе» — уведомить мастера участка.' },
  { e: 'Рекламация', kind: 'смарт-процесс', stages: 'Новая → Выезд и фото → Решение → Исправление в цехе → Закрыта', auto: 'Задача на выезд, контроль срока ответа; на «Исправление в цехе» — создать заказ на переделку.' },
];

function Who({ id }) {
  if (id === 'robot') return <span className="chip h-7 bg-white ring-1 ring-ink-900/10 text-ink-700"><Bot size={14} />Робот Битрикс24</span>;
  return <span className="chip h-7 bg-white ring-1 ring-ink-900/10 pl-1 text-ink-700"><Avatar id={id} size={20} />{PEOPLE[id].role}</span>;
}

const TOC = [['g-min', 'Процесс за минуту'], ['g-steps', 'Как работать: пошагово'], ['g-b24', 'Что настроено в Битрикс24'], ['g-app', 'Приложение в портале'], ['g-data', 'Откуда данные']];

export default function Guide() {
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_250px]">
      <div className="min-w-0">
        <PageHeader kicker="Инструкция" title="Как работать с производством в Битрикс24"
          sub="Приложение и Битрикс24 ведут заказ от договора до отгрузки. Менеджер, конструктор, мастера участков, снабженец и руководитель работают в привычных карточках, канбане и чатах, а сроки считаются сами." />

        <section id="g-min" className="mb-8">
          <SectionTitle title="Процесс за минуту" />
          <ol className="card p-6 grid gap-x-8 gap-y-3 md:grid-cols-2 list-decimal pl-11 text-[14px] leading-relaxed text-ink-700">
            <li><b>Предоплата</b> — робот создаёт производственный заказ и закупки по шаблону изделия.</li>
            <li>Конструктор готовит КД, согласует с клиентом и отмечает этап.</li>
            <li>Планировщик ставит заказ в очередь и считает прогноз отгрузки.</li>
            <li>Снабженец заказывает материалы к дате «заказать до».</li>
            <li>Мастера получают задание на смену в чат участка и отмечают этапы.</li>
            <li>Руководитель производства решает по подсказкам, кого пустить вперёд.</li>
            <li>Менеджер видит дату во вкладке сделки и сообщает клиенту.</li>
            <li>ОТК отмечает упаковку — сделка уходит в доставку. Рекламации возвращаются в очередь.</li>
          </ol>
        </section>

        <section id="g-steps" className="mb-8">
          <SectionTitle title="Как работать: пошагово" sub="Что делает каждый участник, где и что происходит после его действия" />
          <div className="space-y-3">
            {STEPS.map((s, i) => (
              <div key={s.title} className="card p-6 grid grid-cols-[44px_minmax(0,1fr)] gap-4">
                <div className="flex flex-col items-center gap-1.5"><span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><s.Icon size={19} /></span><span className="text-[12px] font-semibold text-ink-400">{i + 1}</span></div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><h3 className="text-[16px] font-semibold text-ink-900">{s.title}</h3><span className="chip bg-ink-100 text-ink-600">{s.when}</span></div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">{s.who.map((w) => <Who key={w} id={w} />)}<span className="text-[12.5px] text-ink-500">· {s.where}</span></div>
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-ink-700">{s.items.map((t) => <li key={t}>{t}</li>)}</ul>
                  <div className="mt-3 rounded-xl bg-good-50 px-4 py-3 text-[13.5px] leading-relaxed text-good-700 ring-1 ring-inset ring-good-500/20"><b>Результат:</b> {s.result}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="g-b24" className="mb-8">
          <SectionTitle title="Что настроено в Битрикс24" sub="Данные живут в CRM, действия выполняют роботы" />
          <div className="card overflow-hidden">
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[760px]">
                <thead className="bg-ink-50/70 border-b hairline"><tr><th className="th pl-6">Сущность</th><th className="th">Стадии</th><th className="th pr-6">Роботы</th></tr></thead>
                <tbody>{B24.map((b) => (
                  <tr key={b.e} className="border-b hairline last:border-0 align-top">
                    <td className="td pl-6 align-top"><div className="font-semibold text-ink-900">{b.e}</div><div className="text-[12px] text-ink-500">{b.kind}</div></td>
                    <td className="td align-top text-[13px] text-ink-700">{b.stages}</td>
                    <td className="td pr-6 align-top text-[13px] text-ink-700">{b.auto}</td>
                  </tr>))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="g-app" className="mb-8">
          <SectionTitle title="Приложение в портале" />
          <div className="card p-6 grid gap-6 md:grid-cols-2 text-[14px] leading-relaxed text-ink-700">
            <div>
              <div className="label mb-1.5">Где видно</div>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>Пункт «Производство» в левом меню портала — все экраны приложения.</li>
                <li>Вкладка «Производство» в карточке сделки — прогноз и текст для клиента.</li>
                <li>Вкладка «Сроки» в карточке производственного заказа.</li>
                <li>Задания на смену — сообщением бота в чатах участков.</li>
              </ul>
            </div>
            <div>
              <div className="label mb-1.5">Как работает</div>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>Читает заказы и закупки через REST Битрикс24, считает очередь и пишет в карточки прогноз отгрузки, статус срока и даты «нужно к».</li>
                <li>Пересчитывает при каждом изменении заказа или закупки и по расписанию.</li>
                <li>Права — по ролям портала: мастер видит свой участок, менеджер — свои сделки.</li>
              </ul>
            </div>
          </div>
        </section>

        <section id="g-data">
          <SectionTitle title="Откуда данные" />
          <div className="card p-6 text-[14px] leading-relaxed text-ink-700">
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Заказы, закупки, рекламации, сделки — смарт-процессы и CRM Битрикс24.</li>
              <li>Остатки материалов — складской учёт Битрикс24 или 1С.</li>
              <li>Нормочасы и мощность участков — «Параметры расчёта», уточняются на пилоте по журналу факта.</li>
              <li>В этом демо все данные условные; «сегодня» зафиксировано на 9 декабря 2026.</li>
            </ul>
          </div>
        </section>
      </div>
      <aside className="hidden xl:block">
        <div className="card sticky top-24 p-5">
          <div className="label mb-3">Содержание</div>
          <nav className="flex flex-col gap-1">{TOC.map(([id, t]) => <a key={id} href={`#/guide`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); }} className="rounded-lg px-3 py-2 text-[13.5px] text-ink-700 hover:bg-white">{t}</a>)}</nav>
        </div>
      </aside>
    </div>
  );
}
