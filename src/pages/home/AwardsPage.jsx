import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Page, Loading, Alert, Field } from "../../components/ui";
import StageNav from "../../components/StageNav";
import api from "../../services/api";

function AwardsPage() {
  const navigate = useNavigate();
  const { stageId } = useParams(); // from /awards/:stageId

  const [stages, setStages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // { [subtitleId]: "link value" }
  const [linkValues, setLinkValues] = useState({});

  // accordion open state: { [titleId]: true/false }
  const [openTitles, setOpenTitles] = useState({});

  // { [subtitleId]: { status: 'sending' | 'success' | 'error', message } }
  const [sendState, setSendState] = useState({});

  // false, когда преподаватель не работает в выбранной организации
  const [isWorkplace, setIsWorkplace] = useState(true);

  // Fetch all stages from API
  useEffect(() => {
    let mounted = true;
    const fetchAwards = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get("/api/award/all");
        if (!mounted) return;
        const data = res.data;
        setStages(data.stages || []);
        setIsWorkplace(data.isWorkplace !== false);
      } catch (e) {
        if (!mounted) return;
        setError("Ошибка загрузки данных. Попробуйте обновить страницу.");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchAwards();
    return () => { mounted = false; };
  }, []);

  // Determine current stage
  const currentStageId = stageId ? Number(stageId) : (stages[0]?.stageId ?? null);
  const currentStage = stages.find((s) => s.stageId === currentStageId) || null;

  // Redirect to first stage if no stageId in URL and stages loaded
  useEffect(() => {
    if (!stageId && stages.length > 0) {
      navigate(`/awards/${stages[0].stageId}`, { replace: true });
    }
  }, [stageId, stages, navigate]);

  // Reset form when stage changes
  useEffect(() => {
    setLinkValues({});
    setOpenTitles({});
    setSendState({});
  }, [currentStageId]);

  const handleLinkChange = useCallback((subtitleId, value) => {
    setLinkValues((prev) => ({ ...prev, [subtitleId]: value }));
    setSendState((prev) => ({ ...prev, [subtitleId]: undefined }));
  }, []);

  const toggleTitle = useCallback((titleId) => {
    setOpenTitles((prev) => ({ ...prev, [titleId]: !prev[titleId] }));
  }, []);

  // Каждая ссылка отправляется своей кнопкой
  const handleSubmit = async (event, subtitleId) => {
    event.preventDefault();
    const link = (linkValues[subtitleId] || "").trim();
    if (!link || sendState[subtitleId]?.status === "sending") return;

    const report = (status, message) =>
      setSendState((prev) => ({ ...prev, [subtitleId]: { status, message } }));

    report("sending");
    try {
      const res = await api.post("/api/teacher/answer", { subtitleId, link });
      // Бэкенд отвечает false, если запись не сохранилась.
      if (res.data === false) throw new Error("save failed");
      setLinkValues((prev) => ({ ...prev, [subtitleId]: "" }));
      report("success", "Отправлено");
    } catch (e) {
      report("error", e.response?.data?.message || "Ошибка при отправке. Попробуйте ещё раз.");
    }
  };

  const handleBack = useCallback(() => {
    navigate(-1);
  }, [navigate]);

  return (
    <Page eyebrow="Личный кабинет" title={currentStage?.stageName ?? "Награды"}>
      <StageNav />

      {loading ? (
        <Loading>Загрузка данных…</Loading>
      ) : error ? (
        <Alert kind="error">{error}</Alert>
      ) : !isWorkplace ? (
        <Alert kind="info">
          Вы не работаете в этой организации, поэтому награды здесь недоступны.
          Выберите своё место работы в шапке или добавьте его в личных данных.
        </Alert>
      ) : !currentStage ? (
        <Alert kind="error">Этап не найден.</Alert>
      ) : (
        <>
          <div className="rp-stack">
            {currentStage.titles.map((title) => {
              const open = !!openTitles[title.titleId];
              return (
                <section className="rp-card rp-accordion" key={title.titleId}>
                  <button
                    className="rp-accordion__head"
                    onClick={() => toggleTitle(title.titleId)}
                    type="button"
                    aria-expanded={open}
                  >
                    <span className="rp-card__title">{title.titleName}</span>
                    <svg className="rp-accordion__chevron" width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
                      <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>

                  {open && (
                    <div className="rp-card__body rp-stack">
                      {title.subtitles.map((sub) => {
                        const state = sendState[sub.subtitleId];
                        const sending = state?.status === "sending";
                        const value = linkValues[sub.subtitleId] || "";
                        return (
                          <form key={sub.subtitleId} onSubmit={(e) => handleSubmit(e, sub.subtitleId)}>
                            <Field label={sub.subtitleName} id={`sub-${sub.subtitleId}`}>
                              <div className="rp-inline-form">
                                <input
                                  id={`sub-${sub.subtitleId}`}
                                  className="rp-input"
                                  type="text"
                                  placeholder="Вставьте ссылку"
                                  value={value}
                                  readOnly={sending}
                                  onChange={(e) => handleLinkChange(sub.subtitleId, e.target.value)}
                                />
                                <button
                                  className="rp-btn rp-btn--primary"
                                  type="submit"
                                  disabled={sending || !value.trim()}
                                  aria-busy={sending}
                                >
                                  {sending ? "Отправка…" : "Отправить"}
                                </button>
                              </div>
                              {(state?.status === "success" || state?.status === "error") && (
                                <span
                                  className={`rp-hint rp-hint--${state.status === "success" ? "ok" : "err"}`}
                                  role={state.status === "error" ? "alert" : "status"}
                                >
                                  {state.message}
                                </span>
                              )}
                            </Field>
                          </form>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          <div className="rp-actions-row">
            <button className="rp-btn rp-btn--outline" onClick={handleBack} type="button">Назад</button>
          </div>
        </>
      )}
    </Page>
  );
}

export default AwardsPage;
