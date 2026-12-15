import type { Metadata } from "next";
import { LegalShell } from "@/components/LegalShell";
import { APP_NAME } from "@/lib/labels";
import { getCookieLocale } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getCookieLocale();
  if (locale === "en") {
    return {
      title: `Privacy Policy — ${APP_NAME}`,
      description: "How EasySch collects, uses, and protects personal data.",
    };
  }
  if (locale === "ru") {
    return {
      title: `Политика конфиденциальности — ${APP_NAME}`,
      description: "Как EasySch собирает, использует и защищает персональные данные.",
    };
  }
  return {
    title: `Політика конфіденційності — ${APP_NAME}`,
    description: "Як EasySch збирає, використовує та захищає персональні дані.",
  };
}

export default async function PrivacyPage() {
  const locale = await getCookieLocale();

  if (locale === "en") {
    return (
      <LegalShell title="Privacy Policy">
        <p className="text-sm text-muted-foreground">Last updated: June 10, 2026</p>
        <p>
          This Policy explains what personal data {APP_NAME} (the &ldquo;Service&rdquo;, &ldquo;we&rdquo;),
          available at <span className="font-medium">easy-sch.com</span>, processes, why we process it,
          and how we protect it. By using the Service, you agree to this Policy.
        </p>
        <h2>1. Data controller</h2>
        <p>
          The Service is operated by the {APP_NAME} team. You can contact us on Telegram:{" "}
          <a href="https://t.me/EasySchBot" className="text-primary hover:underline">https://t.me/EasySchBot</a>.
        </p>
        <h2>2. Data we collect</h2>
        <ul>
          <li>
            <span className="font-medium">Specialist (your) data.</span> Name, email address, and profile photo
            from your Google account when signing in with Google; display name, public link alias, payment details
            text, Telegram chat ID, and subscription status.
          </li>
          <li>
            <span className="font-medium">Your clients&apos; data that you enter.</span> Name (label), Telegram
            contact, and session prices. You enter this data yourself and are responsible for having a legal basis
            to process it.
          </li>
          <li>
            <span className="font-medium">Payment data.</span> For automatic payment matching, the Service reads
            your bank statement through the official bank API in{" "}
            <span className="font-medium">read-only mode</span> (amount, description, transaction ID). We have no
            access to manage your account and cannot initiate any payments on your behalf.
          </li>
          <li>
            <span className="font-medium">Technical data.</span> Session cookies required for sign-in and Service
            operation, plus a language preference cookie.
          </li>
        </ul>
        <h2>3. How we use data</h2>
        <ul>
          <li>delivering core Service features: schedule, payment matching, client balances;</li>
          <li>sending Telegram reminders and notifications to you and your clients;</li>
          <li>managing subscriptions and Service payments;</li>
          <li>providing user support and maintaining security.</li>
        </ul>
        <h2>4. Third-party providers</h2>
        <p>We do not sell personal data. We rely on service providers only as needed to run the Service:</p>
        <ul>
          <li><span className="font-medium">Google / Firebase</span> — sign-in authentication;</li>
          <li><span className="font-medium">Telegram</span> — delivering bot notifications;</li>
          <li><span className="font-medium">Banks</span> (Monobank, PrivatBank, Credit Agricole) — read-only statement retrieval;</li>
          <li><span className="font-medium">Cloudflare</span> and hosting infrastructure — traffic delivery and protection.</li>
        </ul>
        <h2>5. Storage and security</h2>
        <p>
          All connections use HTTPS. Bank API access is configured by you; tokens are stored server-side and never
          returned to the browser. We perform daily database backups and take reasonable measures to protect your data.
        </p>
        <h2>6. Retention</h2>
        <p>
          We retain your data while your account is active. Upon account deletion, associated data is removed within
          a reasonable timeframe unless retention is required by law.
        </p>
        <h2>7. Your rights</h2>
        <p>
          You have the right to access, correct, or delete your data and withdraw consent. To exercise these rights
          or delete your account, message us on Telegram:{" "}
          <a href="https://t.me/EasySchBot" className="text-primary hover:underline">https://t.me/EasySchBot</a>.
        </p>
        <h2>8. Children</h2>
        <p>The Service is intended for adult specialists and is not directed at children.</p>
        <h2>9. Changes to this Policy</h2>
        <p>We may update this Policy. The current version is always available on this page with its revision date.</p>
        <h2>10. Contact</h2>
        <p>
          For any privacy questions, contact us on Telegram:{" "}
          <a href="https://t.me/EasySchBot" className="text-primary hover:underline">https://t.me/EasySchBot</a>.
        </p>
      </LegalShell>
    );
  }

  if (locale === "ru") {
    return (
      <LegalShell title="Политика конфиденциальности">
        <p className="text-sm text-muted-foreground">Последнее обновление: 10 июня 2026 года</p>
        <p>
          Настоящая Политика объясняет, какие персональные данные обрабатывает сервис {APP_NAME}{" "}
          (далее — «Сервис», «мы»), доступный по адресу{" "}
          <span className="font-medium">easy-sch.com</span>, с какой целью и как мы их защищаем.
          Пользуясь Сервисом, вы соглашаетесь с этой Политикой.
        </p>
        <h2>1. Кто обрабатывает данные</h2>
        <p>
          Сервис предоставляет команда {APP_NAME}. Связаться с нами можно в Telegram:{" "}
          <a href="https://t.me/EasySchBot" className="text-primary hover:underline">https://t.me/EasySchBot</a>.
        </p>
        <h2>2. Какие данные мы собираем</h2>
        <ul>
          <li>
            <span className="font-medium">Данные специалиста (вас).</span> Имя, адрес электронной почты
            и фото профиля из вашего аккаунта Google при входе через Google; отображаемое имя, псевдоним
            публичной ссылки, текст платёжных реквизитов, идентификатор чата Telegram, данные о подписке.
          </li>
          <li>
            <span className="font-medium">Данные ваших клиентов, которые вносите вы.</span> Имя (метка),
            контакт в Telegram, стоимость занятий. Вы самостоятельно вносите эти данные и отвечаете за
            наличие правовых оснований для их обработки.
          </li>
          <li>
            <span className="font-medium">Платёжные данные.</span> Для автоматического сопоставления оплат
            Сервис получает банковскую выписку через официальный API банка в режиме{" "}
            <span className="font-medium">только для чтения</span> (сумма, назначение, идентификатор
            транзакции). Мы не имеем доступа к управлению вашим счётом и не можем совершать от вашего имени
            никаких платежей.
          </li>
          <li>
            <span className="font-medium">Технические данные.</span> Файлы cookie сессии, необходимые для
            входа и работы Сервиса, а также cookie выбранного языка.
          </li>
        </ul>
        <h2>3. Зачем мы используем данные</h2>
        <ul>
          <li>предоставление функций Сервиса: расписание, сопоставление оплат, балансы клиентов;</li>
          <li>отправка напоминаний и сообщений в Telegram вам и вашим клиентам;</li>
          <li>учёт подписки и оплаты за Сервис;</li>
          <li>поддержка пользователей и обеспечение безопасности.</li>
        </ul>
        <h2>4. Передача данных третьим сторонам</h2>
        <p>Мы не продаём персональные данные. Мы привлекаем поставщиков исключительно в объёме, необходимом для работы Сервиса:</p>
        <ul>
          <li><span className="font-medium">Google / Firebase</span> — аутентификация входа;</li>
          <li><span className="font-medium">Telegram</span> — доставка сообщений через бота;</li>
          <li><span className="font-medium">Банки</span> (Monobank, ПриватБанк, Credit Agricole) — получение выписки в режиме только для чтения;</li>
          <li><span className="font-medium">Cloudflare</span> и инфраструктура хостинга — доставка и защита трафика.</li>
        </ul>
        <h2>5. Хранение и защита</h2>
        <p>
          Соединение с Сервисом защищено протоколом HTTPS. Доступ к банковскому API настраиваете вы; ключи
          доступа хранятся на сервере и никогда не возвращаются в браузер. Мы выполняем ежедневное резервное
          копирование базы данных и принимаем разумные меры для защиты ваших данных.
        </p>
        <h2>6. Срок хранения</h2>
        <p>
          Мы храним данные, пока активен ваш аккаунт. После удаления аккаунта мы удаляем связанные данные в
          разумный срок, за исключением случаев, когда хранение требуется законом.
        </p>
        <h2>7. Ваши права</h2>
        <p>
          Вы имеете право на доступ, исправление, удаление своих данных и отзыв согласия на обработку. Для
          реализации этих прав или удаления аккаунта напишите нам в Telegram:{" "}
          <a href="https://t.me/EasySchBot" className="text-primary hover:underline">https://t.me/EasySchBot</a>.
        </p>
        <h2>8. Дети</h2>
        <p>Сервис предназначен для совершеннолетних специалистов и не ориентирован на детей.</p>
        <h2>9. Изменения в Политике</h2>
        <p>Мы можем обновлять эту Политику. Актуальная версия всегда доступна на этой странице с указанием даты обновления.</p>
        <h2>10. Контакты</h2>
        <p>
          По любым вопросам о конфиденциальности пишите в Telegram:{" "}
          <a href="https://t.me/EasySchBot" className="text-primary hover:underline">https://t.me/EasySchBot</a>.
        </p>
      </LegalShell>
    );
  }

  return (
    <LegalShell title="Політика конфіденційності">
      <p className="text-sm text-muted-foreground">Останнє оновлення: 10 червня 2026 року</p>

      <p>
        Ця Політика пояснює, які персональні дані обробляє сервіс {APP_NAME}{" "}
        (далі — «Сервіс», «ми»), доступний за адресою{" "}
        <span className="font-medium">easy-sch.com</span>, з якою метою та як ми їх
        захищаємо. Користуючись Сервісом, ви погоджуєтесь із цією Політикою.
      </p>

      <h2>1. Хто обробляє дані</h2>
      <p>
        Сервіс надає команда {APP_NAME}. Зв&apos;язатися з нами можна у Telegram:{" "}
        <a href="https://t.me/EasySchBot" className="text-primary hover:underline">
          https://t.me/EasySchBot
        </a>
        .
      </p>

      <h2>2. Які дані ми збираємо</h2>
      <ul>
        <li>
          <span className="font-medium">Дані спеціаліста (вас).</span> Ім&apos;я,
          адреса електронної пошти та фото профілю з вашого акаунта Google — під час
          входу через Google; відображуване ім&apos;я, псевдонім публічного посилання,
          текст платіжних реквізитів, ідентифікатор чату Telegram, дані про підписку.
        </li>
        <li>
          <span className="font-medium">Дані ваших клієнтів, які вносите ви.</span>{" "}
          Ім&apos;я (мітка), контакт у Telegram, вартість занять. Ви самостійно
          вносите ці дані та відповідаєте за наявність правових підстав для їх обробки.
        </li>
        <li>
          <span className="font-medium">Платіжні дані.</span> Для автоматичного
          зіставлення оплат Сервіс отримує банківську виписку через офіційний API
          банку в режимі{" "}
          <span className="font-medium">тільки для читання</span> (сума, призначення,
          ідентифікатор транзакції). Ми не маємо доступу до керування вашим рахунком і
          не можемо здійснювати від вашого імені жодних платежів.
        </li>
        <li>
          <span className="font-medium">Технічні дані.</span> Файли cookie сесії,
          необхідні для входу та роботи Сервісу.
        </li>
      </ul>

      <h2>3. Навіщо ми використовуємо дані</h2>
      <ul>
        <li>надання функцій Сервісу: розклад, зіставлення оплат, баланси клієнтів;</li>
        <li>надсилання нагадувань і повідомлень у Telegram вам і вашим клієнтам;</li>
        <li>облік підписки та оплати за Сервіс;</li>
        <li>підтримка користувачів та забезпечення безпеки.</li>
      </ul>

      <h2>4. Передача даних третім сторонам</h2>
      <p>
        Ми не продаємо персональні дані. Ми залучаємо постачальників, що допомагають
        надавати Сервіс, виключно в обсязі, потрібному для його роботи:
      </p>
      <ul>
        <li>
          <span className="font-medium">Google / Firebase</span> — автентифікація
          входу;
        </li>
        <li>
          <span className="font-medium">Telegram</span> — доставка повідомлень через
          бота;
        </li>
        <li>
          <span className="font-medium">Банки</span> (Monobank, ПриватБанк, Credit
          Agricole) — отримання виписки в режимі тільки для читання;
        </li>
        <li>
          <span className="font-medium">Cloudflare</span> та інфраструктура хостингу —
          доставка та захист трафіку.
        </li>
      </ul>

      <h2>5. Зберігання та захист</h2>
      <p>
        З&apos;єднання із Сервісом захищене протоколом HTTPS. Доступ до банківського
        API налаштовуєте ви; ключі доступу зберігаються на сервері та ніколи не
        повертаються у браузер. Ми виконуємо щоденне резервне копіювання бази даних.
        Жоден метод передачі чи зберігання не є абсолютно безпечним, але ми вживаємо
        розумних заходів для захисту ваших даних.
      </p>

      <h2>6. Термін зберігання</h2>
      <p>
        Ми зберігаємо дані, доки активний ваш акаунт. Після видалення акаунта ми
        видаляємо пов&apos;язані дані в розумний строк, окрім випадків, коли збереження
        вимагається законом.
      </p>

      <h2>7. Ваші права</h2>
      <p>
        Ви маєте право на доступ, виправлення, видалення своїх даних та відкликання
        згоди на обробку. Для реалізації цих прав, а також щоб видалити акаунт,
        зверніться до нас у Telegram:{" "}
        <a href="https://t.me/EasySchBot" className="text-primary hover:underline">
          https://t.me/EasySchBot
        </a>
        .
      </p>

      <h2>8. Діти</h2>
      <p>
        Сервіс призначений для повнолітніх спеціалістів і не орієнтований на дітей.
      </p>

      <h2>9. Зміни до Політики</h2>
      <p>
        Ми можемо оновлювати цю Політику. Актуальна версія завжди доступна на цій
        сторінці із зазначенням дати оновлення.
      </p>

      <h2>10. Контакти</h2>
      <p>
        З будь-яких питань щодо конфіденційності пишіть у Telegram:{" "}
        <a href="https://t.me/EasySchBot" className="text-primary hover:underline">
          https://t.me/EasySchBot
        </a>
        .
      </p>
    </LegalShell>
  );
}
