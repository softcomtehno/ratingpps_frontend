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

  const [submitStatus, setSubmitStatus] = useState(null); // null | 'sending' | 'success' | 'error'
  const [submitMsg, setSubmitMsg] = useState("");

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
    setSubmitStatus(null);
    setSubmitMsg("");
  }, [currentStageId]);

  const handleLinkChange = useCallback((subtitleId, value) => {
    setLinkValues((prev) => ({ ...prev, [subtitleId]: value }));
  }, []);

  const toggleTitle = useCallback((titleId) => {
    setOpenTitles((prev) => ({ ...prev, [titleId]: !prev[titleId] }));
  }, []);

  // Submit filled links
  const handleSubmit = async () => {
    if (!currentStage) return;

    // Gather all filled subtitle links
    const entries = [];
    currentStage.titles.forEach((title) => {
      title.subtitles.forEach((sub) => {
        const link = (linkValues[sub.subtitleId] || "").trim();
        if (link) {
          entries.push({ subtitleId: sub.subtitleId, link });
        }
      });
    });

    if (entries.length === 0) {
      setSubmitStatus("error");
      setSubmitMsg("Заполните хотя бы одну ссылку перед отправкой.");
      return;
    }

    setSubmitStatus("sending");
    setSubmitMsg("");

    try {
      // Send each entry to the API
      const results = await Promise.all(
        entries.map((entry) =>
          api.post("/api/teacher/answer", entry)
        )
      );
      // Бэкенд отвечает false, если запись не сохранилась.
      if (results.some((res) => res.data === false)) {
        throw new Error("save failed");
      }
      setSubmitStatus("success");
      setSubmitMsg("Данные успешно отправлены!");
    } catch (e) {
      setSubmitStatus("error");
      setSubmitMsg(
        e.response?.data?.message ||
        "Ошибка при отправке данных. Попробуйте ещё раз."
      );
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
                      {title.subtitles.map((sub) => (
                        <Field key={sub.subtitleId} label={sub.subtitleName} id={`sub-${sub.subtitleId}`}>
                          <input
                            id={`sub-${sub.subtitleId}`}
                            className="rp-input"
                            type="text"
                            placeholder="Вставьте ссылку"
                            value={linkValues[sub.subtitleId] || ""}
                            onChange={(e) => handleLinkChange(sub.subtitleId, e.target.value)}
                          />
                        </Field>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          {submitStatus === "success" && <Alert kind="success">{submitMsg}</Alert>}
          {submitStatus === "error" && <Alert kind="error">{submitMsg}</Alert>}

          <div className="rp-actions-row">
            <button className="rp-btn rp-btn--outline" onClick={handleBack} type="button">Назад</button>
            <button
              className="rp-btn rp-btn--primary"
              onClick={handleSubmit}
              disabled={submitStatus === "sending"}
              aria-busy={submitStatus === "sending"}
              type="button"
            >
              {submitStatus === "sending" ? "Отправка…" : "Отправить"}
            </button>
          </div>
        </>
      )}
    </Page>
  );
}

export default AwardsPage;
