import { Button, Modal } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { closeModal } from '@/store/slices/modalSlice';
import { modalType } from '@/components/modals';

function InvalidFileModal() {
    const TITLE = 'Ugyldig fil!';
    const BODY = 'Filen er ugyldig.';
    const dispatch = useDispatch();
    const modal = useSelector((state) =>
        state.modals.added.find(
            (modal) => modal.type === modalType.INVALID_FILE,
        ),
    );
    const show = modal?.visible ?? false;
    const title = modal?.title ?? null;
    const body = modal?.body ?? null;
    const className = modal?.className ?? null;

    function handleOnHide() {
        dispatch(closeModal({ type: modalType.INVALID_FILE }));
    }

    return (
        <Modal
            show={show}
            onHide={handleOnHide}
            animation={false}
            centered
            dialogClassName={className}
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

export default InvalidFileModal;
