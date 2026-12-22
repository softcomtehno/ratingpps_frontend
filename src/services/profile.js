// Куда вести после входа по ответу /api/me: в кабинет или на шаг 2.
export function cabinetPath(me) {
  const incomplete = !me.firstName || !me.teacherOrganizations?.length || me.pendingWorkplaces?.length > 0;
  return incomplete ? '/teacher/step2' : '/private_office';
}
