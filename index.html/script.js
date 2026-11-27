const modal = document.querySelector('#consult-modal');
const modalTitle = document.querySelector('#modal-title');
const membershipPickerElement = document.querySelector('.membership-picker');
const membershipOptionsElement = document.querySelector('#membership-options');
const membershipFallbackElement = document.querySelector('#membership-fallback');
const consultCallButton = document.querySelector('#consult-call-button');
const selectionAlert = document.querySelector('#membership-selection-alert');
const selectionAlertTitle = document.querySelector('#selection-alert-title');

const membershipUiState = {
  status: 'idle',
  items: [],
  selectedIds: [],
  selectionRequired: false,
  requestId: 0,
};

const defaultMemberships = Object.freeze([
  { id: 'personal', name: '개인', identifier: '개인 멤버십' },
  { id: 'corporate-delegate-1', name: '법인 위임1', identifier: '법인 위임 멤버십' },
  { id: 'companion-pm', name: '동반자PM', identifier: '동반자 멤버십' },
]);

let lastFocused = null;
let previousBodyOverflow = '';

function getLocalMembershipFixture() {
  const isLocalPreview = ['127.0.0.1', 'localhost'].includes(window.location.hostname);
  if (!isLocalPreview) return null;

  const fixture = new URLSearchParams(window.location.search).get('membershipTest');
  const fixtures = {
    single: [{ id: 'qa-membership-1', name: '개인', identifier: '개인 멤버십 · 테스트 01' }],
    multiple: [
      { id: 'qa-membership-1', name: '개인', identifier: '개인 멤버십 · 테스트 01' },
      { id: 'qa-membership-2', name: '법인 위임1', identifier: '법인 위임 멤버십 · 테스트 02' },
      { id: 'qa-membership-3', name: '동반자PM', identifier: '동반자 멤버십 · 테스트 03' },
    ],
    empty: [],
  };

  if (fixture === 'error') return { error: true };
  return Object.prototype.hasOwnProperty.call(fixtures, fixture) ? { data: fixtures[fixture] } : null;
}

function normalizeMemberships(payload) {
  if (!Array.isArray(payload)) throw new Error('invalid-membership-payload');

  const memberships = payload.map((item) => {
    if (!item || typeof item !== 'object') throw new Error('invalid-membership-item');

    const id = String(item.id ?? '').trim();
    const name = String(item.name ?? '').trim();
    const identifier = String(item.identifier ?? '').trim();

    if (!id || !name || !identifier) throw new Error('missing-membership-field');
    return { id, name, identifier };
  });

  const ids = new Set();
  memberships.forEach((membership) => {
    if (ids.has(membership.id)) throw new Error('duplicate-membership-id');
    ids.add(membership.id);
  });

  return memberships;
}

function updateConsultCallState() {
  consultCallButton.setAttribute('aria-disabled', 'false');
  consultCallButton.tabIndex = 0;
}

function showMembershipFallback() {
  membershipPickerElement.hidden = false;
  membershipOptionsElement.hidden = true;
  membershipFallbackElement.hidden = false;
  membershipFallbackElement.textContent = '멤버십을 선택해 주세요.';
  membershipUiState.selectedIds = [];
  membershipUiState.selectionRequired = true;
  updateConsultCallState();
}

function showMembershipLoading() {
  membershipPickerElement.hidden = false;
  membershipOptionsElement.hidden = true;
  membershipFallbackElement.hidden = false;
  membershipFallbackElement.textContent = '멤버십 정보를 확인하고 있습니다.';
  membershipUiState.selectedIds = [];
  membershipUiState.selectionRequired = true;
  updateConsultCallState();
}

function selectMembership(membershipId, isSelected) {
  const selectedIds = new Set(membershipUiState.selectedIds);
  if (isSelected) selectedIds.add(membershipId);
  else selectedIds.delete(membershipId);
  membershipUiState.selectedIds = [...selectedIds];

  membershipOptionsElement.querySelectorAll('.membership-option').forEach((option) => {
    const input = option.querySelector('input');
    const optionIsSelected = selectedIds.has(option.dataset.membershipId);
    option.classList.toggle('is-selected', optionIsSelected);
    if (input) input.checked = optionIsSelected;
  });
  updateConsultCallState();
}

function renderMemberships(items) {
  membershipOptionsElement.replaceChildren();

  if (items.length === 0) {
    showMembershipFallback();
    return;
  }

  const availableIds = new Set(items.map((item) => item.id));
  const retainedSelections = membershipUiState.selectedIds.filter((id) => availableIds.has(id));
  const initialSelections = items.length === 1 ? [items[0].id] : retainedSelections;

  items.forEach((membership) => {
    const option = document.createElement('label');
    option.className = 'membership-option';
    option.dataset.membershipId = membership.id;

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = 'consult-membership';
    input.value = membership.id;
    input.checked = initialSelections.includes(membership.id);
    const copy = document.createElement('span');
    copy.className = 'membership-option-copy';
    const name = document.createElement('strong');
    name.textContent = membership.name;
    copy.append(name);

    option.append(input, copy);
    option.classList.toggle('is-selected', input.checked);
    input.addEventListener('change', () => selectMembership(membership.id, input.checked));
    membershipOptionsElement.append(option);
  });

  membershipPickerElement.hidden = false;
  membershipOptionsElement.hidden = false;
  membershipFallbackElement.hidden = true;
  membershipUiState.selectedIds = initialSelections;
  membershipUiState.selectionRequired = true;
  updateConsultCallState();
}

function commitMemberships(payload, requestId) {
  if (requestId !== membershipUiState.requestId) return;

  try {
    const memberships = normalizeMemberships(payload);
    membershipUiState.status = 'ready';
    membershipUiState.items = memberships;
    renderMemberships(memberships);
  } catch {
    membershipUiState.status = 'fallback';
    membershipUiState.items = [];
    showMembershipFallback();
  }
}

function failMembershipRequest(requestId) {
  if (requestId !== membershipUiState.requestId) return;
  membershipUiState.status = 'fallback';
  membershipUiState.items = [];
  showMembershipFallback();
}

async function loadMemberships(force = false) {
  if (!force && ['loading', 'ready'].includes(membershipUiState.status)) return;

  const requestId = membershipUiState.requestId + 1;
  membershipUiState.requestId = requestId;

  const localFixture = getLocalMembershipFixture();
  if (localFixture) {
    membershipUiState.status = 'loading';
    showMembershipLoading();
    window.setTimeout(() => {
      if (localFixture.error) {
        failMembershipRequest(requestId);
      } else {
        commitMemberships(localFixture.data, requestId);
      }
    }, 180);
    return;
  }

  if (typeof window.PLKMembershipDataProvider === 'function') {
    membershipUiState.status = 'loading';
    showMembershipLoading();
    try {
      const memberships = await window.PLKMembershipDataProvider();
      commitMemberships(memberships, requestId);
    } catch {
      failMembershipRequest(requestId);
    }
    return;
  }

  membershipUiState.status = 'ready';
  commitMemberships(defaultMemberships, requestId);
  window.dispatchEvent(new CustomEvent('plk:membership-list-request', { detail: { requestId } }));
}

window.PLKMembershipConsult = Object.freeze({
  setMemberships(payload) {
    const requestId = membershipUiState.requestId + 1;
    membershipUiState.requestId = requestId;
    commitMemberships(payload, requestId);
  },
  setLoading() {
    const requestId = membershipUiState.requestId + 1;
    membershipUiState.requestId = requestId;
    membershipUiState.status = 'loading';
    showMembershipLoading();
  },
  setError() {
    const requestId = membershipUiState.requestId + 1;
    membershipUiState.requestId = requestId;
    failMembershipRequest(requestId);
  },
  reload() {
    return loadMemberships(true);
  },
  getSelectedMembership() {
    const selected = membershipUiState.items.find((item) => membershipUiState.selectedIds.includes(item.id));
    return selected ? { ...selected } : null;
  },
  getSelectedMemberships() {
    return membershipUiState.items
      .filter((item) => membershipUiState.selectedIds.includes(item.id))
      .map((item) => ({ ...item }));
  },
});

function openConsult() {
  lastFocused = document.activeElement;
  previousBodyOverflow = document.body.style.overflow;
  modal.inert = false;
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  loadMemberships();
  window.setTimeout(() => modalTitle?.focus(), 120);
}

function closeConsult() {
  closeSelectionAlert();
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  modal.inert = true;
  document.body.style.overflow = previousBodyOverflow;
  lastFocused?.focus();
}

function openSelectionAlert() {
  selectionAlert.inert = false;
  selectionAlert.classList.add('is-open');
  selectionAlert.setAttribute('aria-hidden', 'false');
  window.setTimeout(() => selectionAlertTitle?.focus(), 0);
}

function closeSelectionAlert() {
  if (!selectionAlert.classList.contains('is-open')) return;
  selectionAlert.classList.remove('is-open');
  selectionAlert.setAttribute('aria-hidden', 'true');
  selectionAlert.inert = true;
  consultCallButton.focus();
}

document.querySelectorAll('.js-open-consult').forEach((button) => button.addEventListener('click', openConsult));
document.querySelectorAll('.js-close-consult').forEach((button) => button.addEventListener('click', closeConsult));
document.querySelectorAll('.js-close-selection-alert').forEach((button) => button.addEventListener('click', closeSelectionAlert));

document.addEventListener('keydown', (event) => {
  if (selectionAlert.classList.contains('is-open')) {
    if (event.key === 'Escape') closeSelectionAlert();
    if (event.key === 'Tab') {
      event.preventDefault();
      document.querySelector('.selection-alert-confirm')?.focus();
    }
    return;
  }

  if (!modal.classList.contains('is-open')) return;

  if (event.key === 'Escape') {
    closeConsult();
    return;
  }

  if (event.key === 'Tab') {
    const focusable = [...modal.querySelectorAll('a[href]:not([aria-disabled="true"]), button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      .filter((element) => !element.hidden);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }
});

consultCallButton.addEventListener('click', (event) => {
  if (membershipUiState.selectedIds.length === 0) {
    event.preventDefault();
    openSelectionAlert();
  }
});

document.querySelectorAll('.faq-question').forEach((button) => {
  const item = button.closest('.faq-item');
  const answer = document.querySelector(`#${button.getAttribute('aria-controls')}`);

  if (!item || !answer) return;

  button.addEventListener('click', () => {
    const willOpen = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(willOpen));
    item.classList.toggle('is-open', willOpen);
    answer.setAttribute('aria-hidden', String(!willOpen));
  });
});
