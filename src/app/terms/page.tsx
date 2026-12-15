import type { Metadata } from "next";
import Link from "next/link";
import { LegalShell } from "@/components/LegalShell";
import { APP_NAME } from "@/lib/labels";
import { getCookieLocale } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getCookieLocale();
  if (locale === "en") {
    return {
      title: `Terms of Service — ${APP_NAME}`,
      description: "Terms of Service for EasySch.",
    };
  }
  if (locale === "ru") {
    return {
      title: `Публичная оферта — ${APP_NAME}`,
      description: "Условия использования сервиса EasySch.",
    };
  }
  return {
    title: `Публічна оферта — ${APP_NAME}`,
    description: "Умови використання сервісу EasySch.",
  };
}

export default async function TermsPage() {
  const locale = await getCookieLocale();

  if (locale === "en") {
    return (
      <LegalShell title="Terms of Service">
        <p className="text-sm text-muted-foreground">Last updated: June 10, 2026</p>
        <p>
          These Terms govern use of {APP_NAME} (the &ldquo;Service&rdquo;), available at{" "}
          <span className="font-medium">easy-sch.com</span>. By registering or using the Service, you accept
          these Terms in full.
        </p>
        <h2>1. Description of Service</h2>
        <p>
          {APP_NAME} is an online tool for independent specialists (tutors, trainers, coaches, etc.) to manage
          schedules, track clients, match payments automatically, and send reminders via Telegram.
        </p>
        <h2>2. Account</h2>
        <p>
          Use of the Service requires signing in with a Google account. You are responsible for safeguarding access
          to your account and for activities performed under it.
        </p>
        <h2>3. Free trial and subscription</h2>
        <ul>
          <li>New users receive a 14-day free trial.</li>
          <li>After the trial ends, continued use requires an active paid subscription.</li>
          <li>
            Subscription payments are processed via Monobank. Renewal is also available via Telegram:{" "}
            <a href="https://t.me/EasySchBot" className="text-primary hover:underline">https://t.me/EasySchBot</a>.
          </li>
          <li>
            A paid subscription grants access for the corresponding period and, unless required by law, is
            non-refundable for time already provided.
          </li>
        </ul>
        <h2>4. User responsibilities</h2>
        <ul>
          <li>when entering client data, you warrant that you have a legal basis and any necessary consent;</li>
          <li>you are responsible for the accuracy of payment details displayed to your clients;</li>
          <li>you will not use the Service for unlawful purposes or infringe third-party rights.</li>
        </ul>
        <h2>5. Bank API access</h2>
        <p>
          Connecting a bank API is optional and configured by you. The Service uses this access strictly in{" "}
          <span className="font-medium">read-only mode</span> to read statements and match payments. The Service
          never manages your account or initiates payments. Automated matching is assistive; final reconciliation
          remains your responsibility.
        </p>
        <h2>6. Limitation of liability</h2>
        <p>
          The Service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. While we make reasonable
          efforts to keep it running smoothly, we cannot guarantee uninterrupted or error-free operation, including
          outages caused by third-party services (Google, Telegram, banks). To the extent permitted by law, we are
          not liable for indirect damages or lost profits.
        </p>
        <h2>7. Intellectual property</h2>
        <p>
          All rights to the Service, its code, design, and brand belong to the Service operator. These Terms grant
          you only the right to use the Service as intended.
        </p>
        <h2>8. Suspension and termination</h2>
        <p>
          We may restrict or terminate access in case of violation of these Terms. You may stop using the Service at
          any time and contact us to delete your account.
        </p>
        <h2>9. Changes to these Terms</h2>
        <p>
          We may update these Terms. The latest version is always published on this page. Continued use after
          changes constitutes acceptance.
        </p>
        <h2>10. Governing law</h2>
        <p>These Terms are governed by the laws of Ukraine.</p>
        <h2>11. Contact</h2>
        <p>
          For questions regarding these Terms, contact us on Telegram:{" "}
          <a href="https://t.me/EasySchBot" className="text-primary hover:underline">https://t.me/EasySchBot</a>.
          Privacy matters are covered in our{" "}
          <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link>.
        </p>
      </LegalShell>
    );
  }

  if (locale === "ru") {
    return (
      <LegalShell title="Условия использования (Публичная оферта)">
        <p className="text-sm text-muted-foreground">Последнее обновление: 10 июня 2026 года</p>
        <p>
          Настоящие Условия регулируют использование сервиса {APP_NAME} (далее — «Сервис»), доступного по адресу{" "}
          <span className="font-medium">easy-sch.com</span>. Регистрируясь или пользуясь Сервисом, вы принимаете
          эти Условия в полном объёме.
        </p>
        <h2>1. Описание Сервиса</h2>
        <p>
          {APP_NAME} — онлайн-инструмент для специалистов (репетиторов, тренеров, коучей и др.) для ведения
          расписания занятий, учёта клиентов, автоматического сопоставления оплат и отправки напоминаний через
          Telegram.
        </p>
        <h2>2. Аккаунт</h2>
        <p>
          Для работы с Сервисом требуется вход через аккаунт Google. Вы отвечаете за сохранность доступа к своему
          аккаунту и за действия, выполняемые под ним.
        </p>
        <h2>3. Пробный период и подписка</h2>
        <ul>
          <li>Новые пользователи получают бесплатный пробный период — 14 дней.</li>
          <li>После окончания пробного периода дальнейшее пользование Сервисом является платным по условиям подписки.</li>
          <li>
            Оплата подписки осуществляется через Monobank. Продление также возможно через обращение в Telegram:{" "}
            <a href="https://t.me/EasySchBot" className="text-primary hover:underline">https://t.me/EasySchBot</a>.
          </li>
          <li>
            Оплаченная подписка предоставляет доступ к Сервису на соответствующий период и, если иное не
            предусмотрено законом, не подлежит возврату за уже предоставленный период.
          </li>
        </ul>
        <h2>4. Обязанности пользователя</h2>
        <ul>
          <li>внося данные своих клиентов, вы гарантируете наличие правовых оснований и необходимого согласия;</li>
          <li>вы несёте ответственность за корректность платёжных реквизитов, показываемых клиентам;</li>
          <li>вы не используете Сервис для незаконной деятельности и не нарушаете права третьих лиц.</li>
        </ul>
        <h2>5. Доступ к банковскому API</h2>
        <p>
          Подключение банковского API добровольно и настраивается вами. Сервис использует этот доступ исключительно
          в режиме <span className="font-medium">только для чтения</span> — для получения выписки и сопоставления
          оплат. Сервис не управляет вашим счётом и не совершает платежей. Автоматическое сопоставление оплат носит
          вспомогательный характер; окончательную сверку расчётов вы выполняете самостоятельно.
        </p>
        <h2>6. Ограничение ответственности</h2>
        <p>
          Сервис предоставляется на условиях «как есть» и «как доступно». Мы прилагаем разумные усилия для его
          бесперебойной работы, но не гарантируем отсутствие перебоев, ошибок или задержек, в том числе со стороны
          сторонних сервисов (Google, Telegram, банки). В пределах, разрешённых законом, мы не несём ответственности
          за косвенные убытки или упущенную выгоду.
        </p>
        <h2>7. Интеллектуальная собственность</h2>
        <p>
          Все права на Сервис, его программный код, дизайн и название принадлежат оператору Сервиса. Настоящие
          Условия не передают вам никаких прав, кроме права пользоваться Сервисом по назначению.
        </p>
        <h2>8. Приостановка и прекращение</h2>
        <p>
          Мы можем ограничить или прекратить доступ к Сервису при нарушении настоящих Условий. Вы можете прекратить
          пользование в любое время, обратившись к нам для удаления аккаунта.
        </p>
        <h2>9. Изменения Условий</h2>
        <p>
          Мы можем обновлять эти Условия. Актуальная версия всегда доступна на этой странице. Продолжение
          пользования Сервисом после изменений означает ваше согласие с ними.
        </p>
        <h2>10. Применимое право</h2>
        <p>К настоящим Условиям применяется законодательство Украины.</p>
        <h2>11. Контакты</h2>
        <p>
          Вопросы по Условиям направляйте в Telegram:{" "}
          <a href="https://t.me/EasySchBot" className="text-primary hover:underline">https://t.me/EasySchBot</a>.
          Вопросы конфиденциальности описаны в{" "}
          <Link href="/privacy" className="text-primary hover:underline">Политике конфиденциальности</Link>.
        </p>
      </LegalShell>
    );
  }

  return (
    <LegalShell title="Умови використання (Публічна оферта)">
      <p className="text-sm text-muted-foreground">Останнє оновлення: 10 червня 2026 року</p>

      <p>
        Ці Умови регулюють користування сервісом {APP_NAME} (далі — «Сервіс»),
        доступним за адресою <span className="font-medium">easy-sch.com</span>.
        Реєструючись або користуючись Сервісом, ви приймаєте ці Умови в повному обсязі.
      </p>

      <h2>1. Опис Сервісу</h2>
      <p>
        {APP_NAME} — це онлайн-інструмент для спеціалістів (репетиторів, тренерів,
        коучів тощо) для ведення розкладу занять, обліку клієнтів, автоматичного
        зіставлення оплат і надсилання нагадувань через Telegram.
      </p>

      <h2>2. Акаунт</h2>
      <p>
        Для роботи із Сервісом потрібен вхід через акаунт Google. Ви відповідаєте за
        збереження доступу до свого акаунта та за дії, що виконуються під ним.
      </p>

      <h2>3. Пробний період та підписка</h2>
      <ul>
        <li>Нові користувачі отримують безкоштовний пробний період — 14 днів.</li>
        <li>
          Після завершення пробного періоду подальше користування Сервісом є платним
          за умовами підписки.
        </li>
        <li>
          Оплата підписки здійснюється через платіжний сервіс Monobank. Продовження
          також можливе через звернення у Telegram:{" "}
          <a href="https://t.me/EasySchBot" className="text-primary hover:underline">
            https://t.me/EasySchBot
          </a>
          .
        </li>
        <li>
          Оплачена підписка надає доступ до Сервісу на відповідний період і, якщо
          інше не передбачено законом, не підлягає поверненню за вже наданий період.
        </li>
      </ul>

      <h2>4. Обов&apos;язки користувача</h2>
      <ul>
        <li>
          вносячи дані своїх клієнтів, ви гарантуєте, що маєте правові підстави для їх
          обробки, і за потреби отримали згоду клієнтів;
        </li>
        <li>
          ви несете відповідальність за коректність платіжних реквізитів, які
          показуєте клієнтам;
        </li>
        <li>
          ви не використовуєте Сервіс для незаконної діяльності та не порушуєте права
          третіх осіб.
        </li>
      </ul>

      <h2>5. Доступ до банківського API</h2>
      <p>
        Підключення банківського API є добровільним і налаштовується вами. Сервіс
        використовує цей доступ виключно в режимі{" "}
        <span className="font-medium">тільки для читання</span> — для отримання виписки
        й зіставлення оплат. Сервіс не керує вашим рахунком і не здійснює платежів.
        Автоматичне зіставлення оплат має допоміжний характер; остаточну звірку
        розрахунків ви виконуєте самостійно.
      </p>

      <h2>6. Обмеження відповідальності</h2>
      <p>
        Сервіс надається на умовах «як є» та «як доступно». Ми докладаємо розумних
        зусиль для його безперебійної роботи, але не гарантуємо відсутності перерв,
        помилок чи затримок, у тому числі з боку сторонніх сервісів (Google, Telegram,
        банки). У межах, дозволених законом, ми не несемо відповідальності за непрямі
        збитки чи упущену вигоду, пов&apos;язані з користуванням Сервісом.
      </p>

      <h2>7. Інтелектуальна власність</h2>
      <p>
        Усі права на Сервіс, його програмний код, дизайн і назву належать оператору
        Сервісу. Ці Умови не передають вам жодних прав на них, окрім права
        користуватися Сервісом за призначенням.
      </p>

      <h2>8. Призупинення та припинення</h2>
      <p>
        Ми можемо обмежити або припинити доступ до Сервісу у разі порушення цих Умов.
        Ви можете припинити користування в будь-який час, звернувшись до нас для
        видалення акаунта.
      </p>

      <h2>9. Зміни Умов</h2>
      <p>
        Ми можемо оновлювати ці Умови. Актуальна версія завжди доступна на цій
        сторінці. Продовження користування Сервісом після змін означає вашу згоду з
        ними.
      </p>

      <h2>10. Застосовне право</h2>
      <p>
        До цих Умов застосовується законодавство України.
      </p>

      <h2>11. Контакти</h2>
      <p>
        Питання щодо Умов надсилайте у Telegram:{" "}
        <a href="https://t.me/EasySchBot" className="text-primary hover:underline">
          https://t.me/EasySchBot
        </a>
        . Питання конфіденційності описані в{" "}
        <Link href="/privacy" className="text-primary hover:underline">
          Політиці конфіденційності
        </Link>
        .
      </p>
    </LegalShell>
  );
}
