import Swal from 'sweetalert2';
import 'sweetalert2/dist/sweetalert2.min.css';

const baseSwalOptions = {
  customClass: {
    popup: 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200',
    title: 'text-lg font-bold',
    confirmButton: 'bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600',
    cancelButton: 'bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600',
  },
  buttonsStyling: false,
};

export const showSuccessAlert = (title: string, text: string, allowOutsideClick = true, restoreFocus?: () => void) => {
  return Swal.fire({
    ...baseSwalOptions,
    returnFocus: !restoreFocus,
    didClose: restoreFocus,
    allowOutsideClick,
    icon: 'success',
    title: title,
    text: text,
    confirmButtonText: 'OK',
  });
};

export const showDeniedAlert = (title: string, text: string, restoreFocus?: () => void) => {
  Swal.fire({
    ...baseSwalOptions,
    returnFocus: !restoreFocus,
    didClose: restoreFocus,
    icon: 'error',
    title: title,
    text: text,
    confirmButtonText: 'OK',
  });
};

export const showDangerAlert = (title: string, text: string) => {
  Swal.fire({
    ...baseSwalOptions,
    icon: 'warning',
    title: title,
    text: text,
    confirmButtonText: 'OK',
  });
};

const reasonDialogOptions = {
  ...baseSwalOptions,
  customClass: { ...baseSwalOptions.customClass, actions: 'gap-3' },
};

export const confirmAvatarDeletion = () => Swal.fire({
  ...reasonDialogOptions,
  customClass: {
    ...reasonDialogOptions.customClass,
    confirmButton: 'rounded bg-red-700 px-4 py-2 text-white hover:bg-red-800',
    cancelButton: 'rounded border border-current px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700',
  },
  title: 'Delete this picture permanently?',
  text: 'You will lose the option to restore this picture.',
  icon: 'warning',
  showCancelButton: true,
  reverseButtons: true,
  focusCancel: true,
  confirmButtonText: 'Delete permanently',
});

export const askForRejectionReason = (postTitle: string, reason = '') => Swal.fire<string>({
  ...reasonDialogOptions,
  title: 'Reject post',
  text: postTitle,
  input: 'textarea',
  inputLabel: 'Reason for the author (required)',
  customClass: {
    ...reasonDialogOptions.customClass,
    confirmButton: 'rounded bg-red-700 px-4 py-2 text-white enabled:hover:bg-red-800 disabled:pointer-events-none disabled:opacity-50',
    cancelButton: 'rounded border border-current px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700',
  },
  reverseButtons: true,
  didOpen: () => {
    const input = Swal.getInput();
    const confirm = Swal.getConfirmButton();
    if (!input || !confirm) return;
    const wrapper = document.createElement('span');
    confirm.before(wrapper);
    wrapper.append(confirm);
    const syncReason = () => {
      confirm.disabled = !input.value.trim();
      wrapper.title = confirm.disabled ? 'Enter a rejection reason to continue.' : '';
      wrapper.style.cursor = confirm.disabled ? 'not-allowed' : '';
    };
    input.setAttribute('aria-required', 'true');
    input.addEventListener('input', syncReason);
    syncReason();
  },
  inputValue: reason,
  inputValidator: value => !value.trim() && 'Enter a rejection reason.',
  showCancelButton: true,
  confirmButtonText: 'Reject post',
});

export const askForSelfApprovalReason = () => Swal.fire<string>({
  ...reasonDialogOptions,
  title: 'Approve as the only reviewer',
  input: 'textarea',
  inputLabel: 'Reason for self-approval',
  inputValidator: value => !value.trim() && 'Enter a reason for the moderation history.',
  showCancelButton: true,
  confirmButtonText: 'Approve',
});

export const askForVisibilityReason = (postTitle: string, hidden: boolean, restoreFocus?: () => void) => Swal.fire<string>({
  ...reasonDialogOptions,
  returnFocus: !restoreFocus,
  didClose: restoreFocus,
  title: hidden ? 'Hide published post?' : 'Restore published post?',
  text: postTitle,
  input: 'textarea',
  inputLabel: 'Reason for the author and moderation history',
  inputAttributes: { maxlength: '1000' },
  inputValidator: value => !value.trim() && 'Enter a reason.',
  showCancelButton: true,
  confirmButtonText: hidden ? 'Hide post' : 'Restore post',
});

export const showShareLink = (url: string) => Swal.fire({
  ...baseSwalOptions,
  title: 'Share this post',
  input: 'url',
  inputLabel: 'Public link',
  inputValue: url,
  inputAttributes: { readonly: 'true' },
  confirmButtonText: 'Close',
  didOpen: () => {
    const input = Swal.getInput();
    input?.focus();
    input?.select();
  },
});

export const confirmItemDeletion = (name: string, restoreFocus?: () => void) => Swal.fire({
  ...reasonDialogOptions,
  returnFocus: !restoreFocus,
  didClose: restoreFocus,
  title: 'Delete this item?',
  text: name,
  icon: 'warning',
  showCancelButton: true,
  reverseButtons: true,
  focusCancel: true,
  confirmButtonText: 'Delete',
  customClass: {
    ...reasonDialogOptions.customClass,
    confirmButton: 'rounded bg-red-700 px-4 py-2 text-white hover:bg-red-800',
    cancelButton: 'rounded border border-current px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700',
  },
});