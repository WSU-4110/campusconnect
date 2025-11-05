package com.example.campusconnect12;

import org.junit.Test;
import static org.junit.Assert.*;
import java.util.List;

public class MyAdapterTest {

    @Test
    public void testAdapterClassExists() {
        assertNotNull(MyAdapter.class);
    }

    @Test
    public void testAdapterHasViewHolderClass() {
        assertNotNull(MyAdapter.ViewHolder.class);
    }

    @Test
    public void testAdapterHasOnItemClickListenerInterface() {
        assertNotNull(MyAdapter.OnItemClickListener.class);
    }

    @Test
    public void testUpdateDataMethodExists() {
        try {
            MyAdapter.class.getMethod("updateData", List.class);
            assertTrue(true);
        } catch (NoSuchMethodException e) {
            fail("updateData method not found");
        }
    }

    @Test
    public void testGetItemCountMethodExists() {
        try {
            MyAdapter.class.getMethod("getItemCount");
            assertTrue(true);
        } catch (NoSuchMethodException e) {
            fail("getItemCount method not found");
        }
    }

    @Test
    public void testOnBindViewHolderMethodExists() {
        try {
            MyAdapter.class.getMethod("onBindViewHolder", MyAdapter.ViewHolder.class, int.class);
            assertTrue(true);
        } catch (NoSuchMethodException e) {
            fail("onBindViewHolder method not found");
        }
    }
}