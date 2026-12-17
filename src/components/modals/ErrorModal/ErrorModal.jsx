import { Button, Modal } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { closeModal } from '@/store/slices/modalSlice';
import { modalType } from '@/components/modals';

function ErrorModal() {
    const TITLE = 'Feil!';
    const BODY = 'En feil har oppstått.';
    const dispatch = useDispatch();
    const modal = useSelector((state) =>
        state.modals.added.find((modal) => modal.type === modalType.ERROR),
    );
    const show = modal?.visible ?? false;
    const title = modal?.title ?? null;
    const body = modal?.body ?? null;
    const className = modal?.className ?? null;

    function handleOnHide() {
        dispatch(closeModal({ type: modalType.ERROR }));
        document.dispatchEvent(new CustomEvent('onErrorModalClose', null));
    }

    return (
        <Modal
            show={show}
            onHide={handleOnHide}
            animation={false}
            centered
            dialogClassName={`error-dialog ${className}`}
        >
            <Modal.Header closeButton>
                <Modal.Title>{title || TITLE}</Modal.Title>
            </Modal.Header>
            <Modal.Body>{body || BODY}</Modal.Body>
            <Modal.Footer>
                <Button
                    variant="primary"
                    onClick={handleOnHide}
                >
                    Lukk
                </Button>
            </Modal.Footer>
        </Modal>
    );
}

export default ErrorModal;
