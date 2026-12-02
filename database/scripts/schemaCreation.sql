-- schemaCreation.sql: the full schema for a FIRST-TIME setup (structure only).
-- Mirrors every updateScripts/NNNN.sql; the last line records the latest update script,
-- so `npm run updatedb` on a fresh database finds nothing left to run.
-- Keep in step with updateScripts: every structure change is made in both places.

CREATE EXTENSION IF NOT EXISTS vector;
CREATE SCHEMA IF NOT EXISTS core;
CREATE SCHEMA IF NOT EXISTS bronze;
CREATE SCHEMA IF NOT EXISTS silver;
CREATE SCHEMA IF NOT EXISTS gold;
CREATE SCHEMA IF NOT EXISTS chat;
CREATE SCHEMA IF NOT EXISTS rag;

CREATE TABLE IF NOT EXISTS core.scripts (
    scripts_id serial,
    file_name text NOT NULL,
    script_number integer NOT NULL,
    created_date timestamp with time zone NOT NULL DEFAULT now(),
    updated_date timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT scripts_pkey PRIMARY KEY (scripts_id)
);

CREATE TABLE IF NOT EXISTS core.office (
    office_id serial,
    name text NOT NULL,
    code text NOT NULL,
    address text NOT NULL DEFAULT '',
    document_text text NOT NULL DEFAULT '',
    document_status text NOT NULL DEFAULT 'NONE',
    created_date timestamp with time zone NOT NULL DEFAULT now(),
    updated_date timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT office_pkey PRIMARY KEY (office_id),
    CONSTRAINT unique_office_code UNIQUE (code),
    CONSTRAINT check_office_document_status CHECK (document_status IN ('NONE','QUEUED','READY','FAILED'))
);
COMMENT ON COLUMN core.office.document_text IS 'Office knowledge document. Sections are separated by a line containing only ---. Used for RAG.';
COMMENT ON COLUMN core.office.document_status IS 'State of embedding generation for document_text.';

CREATE TABLE IF NOT EXISTS core.department (
    department_id serial,
    office_id integer NOT NULL,
    name text NOT NULL,
    description text NOT NULL DEFAULT '',
    created_date timestamp with time zone NOT NULL DEFAULT now(),
    updated_date timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT department_pkey PRIMARY KEY (department_id),
    CONSTRAINT fk_department_office FOREIGN KEY (office_id) REFERENCES core.office (office_id),
    CONSTRAINT unique_department_name UNIQUE (office_id, name)
);

CREATE TABLE IF NOT EXISTS core.role (
    role_id serial,
    name text NOT NULL,
    level integer NOT NULL,
    needs_department boolean NOT NULL DEFAULT true,
    created_date timestamp with time zone NOT NULL DEFAULT now(),
    updated_date timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT role_pkey PRIMARY KEY (role_id),
    CONSTRAINT unique_role_name UNIQUE (name)
);
COMMENT ON COLUMN core.role.needs_department IS 'false for GM: the GM heads the whole office and has no department.';

CREATE TABLE IF NOT EXISTS core.employee (
    employee_id serial,
    name text NOT NULL,
    email text NOT NULL,
    password_hash text NOT NULL,
    phone text NOT NULL DEFAULT '',
    office_id integer NOT NULL,
    department_id integer NULL,
    role_id integer NOT NULL,
    is_active boolean NOT NULL DEFAULT true,
    created_date timestamp with time zone NOT NULL DEFAULT now(),
    updated_date timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT employee_pkey PRIMARY KEY (employee_id),
    CONSTRAINT unique_employee_email UNIQUE (email),
    CONSTRAINT fk_employee_office FOREIGN KEY (office_id) REFERENCES core.office (office_id),
    CONSTRAINT fk_employee_department FOREIGN KEY (department_id) REFERENCES core.department (department_id),
    CONSTRAINT fk_employee_role FOREIGN KEY (role_id) REFERENCES core.role (role_id)
);

CREATE TABLE IF NOT EXISTS core.admin_user (
    admin_user_id serial,
    name text NOT NULL,
    email text NOT NULL,
    password_hash text NOT NULL,
    is_active boolean NOT NULL DEFAULT true,
    created_date timestamp with time zone NOT NULL DEFAULT now(),
    updated_date timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT admin_user_pkey PRIMARY KEY (admin_user_id),
    CONSTRAINT unique_admin_user_email UNIQUE (email)
);

CREATE TABLE IF NOT EXISTS core.status (
    status_id integer NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    is_processed boolean NOT NULL DEFAULT false,
    created_date timestamp with time zone NOT NULL DEFAULT now(),
    updated_date timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT status_pkey PRIMARY KEY (status_id),
    CONSTRAINT unique_status_code UNIQUE (code)
);

-- bronze: what the petitioner gave us, untouched
CREATE TABLE IF NOT EXISTS bronze.petition (
    petition_id serial,
    office_id integer NOT NULL,
    cloud_key text NOT NULL,
    content_type text NOT NULL DEFAULT 'image/jpeg',
    email text NOT NULL,
    status_id integer NOT NULL DEFAULT 1,
    created_date timestamp with time zone NOT NULL DEFAULT now(),
    updated_date timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT petition_pkey PRIMARY KEY (petition_id),
    CONSTRAINT fk_petition_office FOREIGN KEY (office_id) REFERENCES core.office (office_id),
    CONSTRAINT fk_petition_status FOREIGN KEY (status_id) REFERENCES core.status (status_id)
);
CREATE INDEX IF NOT EXISTS idx_petition_status ON bronze.petition (office_id, status_id);

-- silver: what we extracted from the image
CREATE TABLE IF NOT EXISTS silver.petition_data (
    petition_data_id serial,
    petition_id integer NOT NULL,
    petitioner_name text NOT NULL DEFAULT '',
    petitioner_phone text NOT NULL DEFAULT '',
    petitioner_address text NOT NULL DEFAULT '',
    petition_date text NOT NULL DEFAULT '',
    subject text NOT NULL DEFAULT '',
    body_text text NOT NULL DEFAULT '',
    language text NOT NULL DEFAULT '',
    raw_extraction jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_date timestamp with time zone NOT NULL DEFAULT now(),
    updated_date timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT petition_data_pkey PRIMARY KEY (petition_data_id),
    CONSTRAINT unique_petition_data_petition UNIQUE (petition_id),
    CONSTRAINT fk_petition_data_petition FOREIGN KEY (petition_id) REFERENCES bronze.petition (petition_id)
);

-- gold: what we generated from the extracted data
CREATE TABLE IF NOT EXISTS gold.petition_routing (
    petition_routing_id serial,
    petition_id integer NOT NULL,
    department_id integer NULL,
    category text NOT NULL DEFAULT '',
    urgency text NOT NULL DEFAULT 'NORMAL',
    summary text NOT NULL DEFAULT '',
    confidence numeric(4,3) NOT NULL DEFAULT 0,
    reasoning text NOT NULL DEFAULT '',
    needs_manual_review boolean NOT NULL DEFAULT false,
    created_date timestamp with time zone NOT NULL DEFAULT now(),
    updated_date timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT petition_routing_pkey PRIMARY KEY (petition_routing_id),
    CONSTRAINT unique_petition_routing_petition UNIQUE (petition_id),
    CONSTRAINT fk_petition_routing_petition FOREIGN KEY (petition_id) REFERENCES bronze.petition (petition_id),
    CONSTRAINT fk_petition_routing_department FOREIGN KEY (department_id) REFERENCES core.department (department_id),
    CONSTRAINT check_petition_routing_urgency CHECK (urgency IN ('LOW','NORMAL','HIGH','URGENT'))
);

CREATE TABLE IF NOT EXISTS gold.petition_assignment (
    petition_assignment_id serial,
    petition_id integer NOT NULL,
    employee_id integer NOT NULL,
    assigned_by_employee_id integer NULL,
    created_date timestamp with time zone NOT NULL DEFAULT now(),
    updated_date timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT petition_assignment_pkey PRIMARY KEY (petition_assignment_id),
    CONSTRAINT unique_petition_assignment_petition UNIQUE (petition_id),
    CONSTRAINT fk_petition_assignment_petition FOREIGN KEY (petition_id) REFERENCES bronze.petition (petition_id),
    CONSTRAINT fk_petition_assignment_employee FOREIGN KEY (employee_id) REFERENCES core.employee (employee_id),
    CONSTRAINT fk_petition_assignment_by FOREIGN KEY (assigned_by_employee_id) REFERENCES core.employee (employee_id)
);

CREATE TABLE IF NOT EXISTS gold.petition_history (
    petition_history_id serial,
    petition_id integer NOT NULL,
    employee_id integer NULL,
    action text NOT NULL,
    note text NOT NULL DEFAULT '',
    created_date timestamp with time zone NOT NULL DEFAULT now(),
    updated_date timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT petition_history_pkey PRIMARY KEY (petition_history_id),
    CONSTRAINT fk_petition_history_petition FOREIGN KEY (petition_id) REFERENCES bronze.petition (petition_id),
    CONSTRAINT fk_petition_history_employee FOREIGN KEY (employee_id) REFERENCES core.employee (employee_id)
);
COMMENT ON TABLE gold.petition_history IS 'Audit trail of one petition. employee_id is NULL for system (AI pipeline) actions.';

-- chat: public chatbot
CREATE TABLE IF NOT EXISTS chat.session (
    session_id serial,
    office_id integer NOT NULL,
    email text NULL,
    name text NULL,
    created_date timestamp with time zone NOT NULL DEFAULT now(),
    updated_date timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT session_pkey PRIMARY KEY (session_id),
    CONSTRAINT fk_session_office FOREIGN KEY (office_id) REFERENCES core.office (office_id)
);

CREATE TABLE IF NOT EXISTS chat.session_log (
    session_log_id serial,
    session_id integer NOT NULL,
    message text NOT NULL,
    is_system boolean NOT NULL DEFAULT false,
    created_date timestamp with time zone NOT NULL DEFAULT now(),
    updated_date timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT session_log_pkey PRIMARY KEY (session_log_id),
    CONSTRAINT fk_session_log_session FOREIGN KEY (session_id) REFERENCES chat.session (session_id)
);
COMMENT ON COLUMN chat.session_log.is_system IS 'true = written by the chatbot, false = written by the visitor.';

-- rag: one row per section of an office document
CREATE TABLE IF NOT EXISTS rag.doc_embeddings (
    doc_embedding_id serial,
    office_id integer NOT NULL,
    section_index integer NOT NULL,
    content text NOT NULL,
    embedding vector(768) NOT NULL,
    created_date timestamp with time zone NOT NULL DEFAULT now(),
    updated_date timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT doc_embeddings_pkey PRIMARY KEY (doc_embedding_id),
    CONSTRAINT fk_doc_embeddings_office FOREIGN KEY (office_id) REFERENCES core.office (office_id)
);
CREATE INDEX IF NOT EXISTS idx_doc_embeddings_office ON rag.doc_embeddings (office_id);

INSERT INTO core.scripts (file_name, script_number) VALUES ('0001.sql', 1);
