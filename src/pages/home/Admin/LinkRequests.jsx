import { useCallback, useEffect, useState } from "react";
import PropTypes from "prop-types";
import api from "../../../services/api";
import { Alert, ConfirmButton, Modal } from "../../../components/ui";
import { shownEmail } from "./shownEmail";

// Подписи прав содержат запятые, поэтому разделяются точкой с запятой.
const rightsOf = (candidate) => (candidate.rights ?? []).join("; ");

const date = (value) => new Date(value).toLocaleDateString("ru-RU");

// Заявки на связь: человек из Bilimtrack похож на несвязанный аккаунт рейтинга,
// и суперадмин решает, чей это аккаунт.
function LinkRequests({ onResolved }) {
  const [requests, setRequests] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [linking, setLinking] = useState(null); // { request, candidate }

  const load = useCallback(
    () =>
      api.get("/api/admin/link-requests", { skipOrganization: true })
        .then((res) => setRequests(Array.isArray(res.data) ? res.data : []))
        .catch((err) => setError(err.response?.data?.message ?? "Не удалось загрузить заявки")),
    []
  );

  useEffect(() => { load(); }, [load]);

  const resolve = async (id, teacherId) => {
    setBusy(true);
    setError("");
    try {
      await api.post(`/api/admin/link-requests/${id}/resolve`, { teacherId }, { skipOrganization: true });
      onResolved();
    } catch (err) {
      setError(err.response?.data?.message ?? "Не удалось обработать заявку");
    }
    // И после отказа: заявку мог уже закрыть кто-то другой.
    await load();
    setBusy(false);
    setLinking(null);
  };

  if (!error && requests.length === 0) return null;

  return (
    <section className="rp-card">
      <div className="rp-card__head">
        <div>
          <h2 className="rp-card__title">Заявки на связь</h2>
          <p className="rp-card__sub">
            Свяжите человека из Bilimtrack с его прежним аккаунтом: он получит этот аккаунт и все его награды.
          </p>
        </div>
      </div>
      <div className="rp-card__body rp-stack">
        {error && <Alert kind="error" onClose={() => setError("")}>{error}</Alert>}
        {requests.map((request) => (
          <div key={request.id} className="rp-stack">
            <div>
              <div className="rp-list-card__title">{request.fullName}</div>
              <div className="rp-list-card__sub">
                {shownEmail(request.email)} · заявка от {date(request.createdAt)}
              </div>
            </div>
            <div className="rp-list">
              {request.candidates.map((candidate) => (
                <div key={candidate.teacherId} className="rp-list-card">
                  <div className="rp-list-card__main">
                    <div className="rp-list-card__title">{candidate.fullName}</div>
                    <div className="rp-list-card__sub">{shownEmail(candidate.email)} · Наград: {candidate.answers}</div>
                    {rightsOf(candidate) && <div className="rp-list-card__sub">Права: {rightsOf(candidate)}</div>}
                  </div>
                  <div className="rp-list-card__aside">
                    <button type="button" className="rp-btn rp-btn--sm rp-btn--outline" disabled={busy} onClick={() => setLinking({ request, candidate })}>
                      Связать
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="rp-actions-row">
              <ConfirmButton
                tone="neutral"
                label="Создать новый аккаунт"
                confirmLabel="Да, создать новый"
                disabled={busy}
                onConfirm={() => resolve(request.id, null)}
              />
            </div>
          </div>
        ))}
      </div>
      {linking && (
        <Modal
          title="Связать аккаунты?"
          onClose={busy ? () => {} : () => setLinking(null)}
          footer={
            <>
              <button type="button" className="rp-btn rp-btn--outline" disabled={busy} onClick={() => setLinking(null)}>Отмена</button>
              <button
                type="button"
                className="rp-btn rp-btn--primary"
                disabled={busy}
                aria-busy={busy}
                // Второе нажатие двойного клика по «Связать» не подтверждает.
                onClick={(e) => { if (e.detail <= 1) resolve(linking.request.id, linking.candidate.teacherId); }}
              >
                Да, связать
              </button>
            </>
          }
        >
          <p className="rp-muted-text">
            <strong>{linking.request.fullName}</strong> из Bilimtrack получит аккаунт рейтинга{" "}
            <strong>{linking.candidate.fullName}</strong> ({shownEmail(linking.candidate.email)}), наград: {linking.candidate.answers}.
          </p>
          {rightsOf(linking.candidate) && (
            <Alert kind="warning">Вместе с наградами перейдут права: {rightsOf(linking.candidate)}.</Alert>
          )}
          <Alert kind="warning">Это действие нельзя отменить на этой странице.</Alert>
        </Modal>
      )}
    </section>
  );
}

LinkRequests.propTypes = { onResolved: PropTypes.func.isRequired };

export default LinkRequests;
